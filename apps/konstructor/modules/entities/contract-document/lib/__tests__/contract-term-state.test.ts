import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE } from '../../../complect-variant/model/dto';
import { rootStateWith, withClientType } from '../../../document-payload/lib/__fixtures__/root-state';
import { contractDocumentActions, contractDocumentReducer } from '../../model/ContractDocumentSlice';
import type { ContractFormField } from '../../model/dto';
import { contractUnitsState, twoVariantRecords } from '../__fixtures__/contract-units-state';
import { generalOf } from '../__fixtures__/contract-general';
import {
    CONTRACT_TERM_BLOCKER,
    buildContractGenerateRequest,
    buildUnitContractGenerateRequest,
    contractRequestBlocker,
} from '../build-contract-request';
import { contractMonthsOf } from '../contract-term-of-state';
import { selectContractTermPlans } from '../select-contract-term-plans';
import { selectContractUnits } from '../select-contract-units';

/**
 * Срок договора в состоянии приложения: планы окна подтверждения и поле
 * `contractMonths` запроса считаются одним кодом от одних и тех же данных.
 */

const withDocument = (state: RootState, document: RootState['contractDocument']): RootState => ({
    ...state,
    contractDocument: document,
});

const withDates = (state: RootState, start: string, end: string): RootState =>
    withDocument(
        state,
        contractDocumentReducer(
            state.contractDocument,
            contractDocumentActions.setDealFieldsDefaults({ contract_start: start, contract_end: end }),
        ),
    );

/** Бюджетная организация с договором услуг, одна единица товара. */
const budgetState = (quantity = 1): RootState => withClientType(rootStateWith(generalOf('internet', quantity)), 'state');

/** Поле формы договора со сроком: бэк отдаёт `code`, в сгенерированном типе его нет. */
const monthsField = (value: string): ContractFormField => {
    const field = {
        type: 'string' as const,
        name: 'Количество месяцев действия договора',
        isRequired: false,
        includes: [],
        group: 'contract' as const,
        isActive: true,
        isDisable: false,
        order: 11,
        value,
        code: 'contractQuantity',
    };
    return field;
};

const withForm = (state: RootState, contractForm: ContractFormField[]): RootState =>
    withDocument(
        state,
        contractDocumentReducer(
            state.contractDocument,
            contractDocumentActions.formLoaded({ contractForm, specification: [] }),
        ),
    );

describe('срок живого договора в запросе', () => {
    it('даты договора: contractMonths уходит в contract/generate', () => {
        const state = withDates(budgetState(), '2026-11-01', '2027-10-31');
        expect(contractMonthsOf(state)).toBe(12);
        expect(buildContractGenerateRequest(state)?.contractMonths).toBe(12);
    });

    it('дат нет: срок по количеству товара', () => {
        expect(buildContractGenerateRequest(budgetState(5))?.contractMonths).toBe(5);
    });

    it('не бюджетник: срок по количеству товара, даты его не меняют', () => {
        const state = withDates(rootStateWith(generalOf('internet', 3)), '2026-11-01', '2027-10-31');
        expect(buildContractGenerateRequest(state)?.contractMonths).toBe(3);
    });

    it('абонемент: срок абонемента при любых датах', () => {
        const state = withDates(rootStateWith(generalOf('abonYear')), '2026-11-01', '2027-04-30');
        expect(buildContractGenerateRequest(state)?.contractMonths).toBe(12);
    });

    it('срок определить нельзя: подпись к кнопке и запроса нет', () => {
        const state = budgetState(0);
        expect(contractRequestBlocker(state)).toBe(CONTRACT_TERM_BLOCKER);
        expect(buildContractGenerateRequest(state)).toBeNull();
    });
});

describe('правка срока в окне подтверждения', () => {
    it('смена даты пересчитывает план сразу', () => {
        const before = selectContractTermPlans(withDates(budgetState(), '2026-11-01', '2027-10-31'));
        const after = selectContractTermPlans(withDates(budgetState(), '2026-11-01', '2027-04-30'));
        expect(before.single?.months).toBe(12);
        expect(after.single?.months).toBe(6);
    });

    it('правка даты через действие стора доходит до запроса', () => {
        const state = withDates(budgetState(), '2026-11-01', '2027-10-31');
        const edited = withDocument(
            state,
            contractDocumentReducer(
                state.contractDocument,
                contractDocumentActions.setDealField({ code: 'contract_end', value: '2026-12-31' }),
            ),
        );
        expect(selectContractTermPlans(edited).single?.months).toBe(2);
        expect(buildContractGenerateRequest(edited)?.contractMonths).toBe(2);
    });

    it('поле формы со сроком правится и работает, пока дат нет', () => {
        const base = withForm(budgetState(), [monthsField('')]);
        expect(selectContractTermPlans(base).single).toMatchObject({ formMonths: '', months: 1 });
        const edited = withDocument(
            base,
            contractDocumentReducer(base.contractDocument, contractDocumentActions.contractMonthsSet('24')),
        );
        expect(selectContractTermPlans(edited).single).toMatchObject({ formMonths: '24', months: 24 });
        expect(buildContractGenerateRequest(edited)?.contractMonths).toBe(24);
    });

    it('поля срока в форме нет: правка ничего не создаёт, срок по количеству', () => {
        const base = withForm(budgetState(4), []);
        const edited = withDocument(
            base,
            contractDocumentReducer(base.contractDocument, contractDocumentActions.contractMonthsSet('24')),
        );
        expect(edited.contractDocument.contractForm).toEqual([]);
        expect(selectContractTermPlans(edited).single).toMatchObject({ formMonths: null, months: 4 });
    });

    it('планы кэшируются: тот же вход даёт тот же объект', () => {
        const state = budgetState();
        expect(selectContractTermPlans(state)).toBe(selectContractTermPlans({ ...state }));
    });
});

describe('срок договорных единиц', () => {
    const state = contractUnitsState(COMPLECT_MODE.multi_contract, twoVariantRecords());

    it('у каждой единицы свой план с названием варианта', () => {
        const plans = selectContractTermPlans(state);
        expect(plans.units.map(unit => unit.title)).toEqual(['Бухгалтеру', 'Юристу']);
        expect(plans.units.map(unit => unit.plan?.months)).toEqual([12, 12]);
    });

    it('запрос единицы несёт её срок', () => {
        const unit = selectContractUnits(state).units[0]!;
        const request = buildUnitContractGenerateRequest(state, unit, { specification: [], contractNumber: '' });
        expect(request?.contractMonths).toBe(12);
    });

    it('срок единицы читает поле формы своей единицы', () => {
        const unit = selectContractUnits(state).units[0]!;
        const withUnitForm = withDocument(state, {
            ...state.contractDocument,
            units: {
                [unit.key]: {
                    formStatus: 'ready',
                    formError: null,
                    contractForm: [monthsField('9')],
                    specification: [],
                    contractNumber: '',
                    generate: { status: 'idle', error: null, link: null, documentName: null, savedToDisk: null },
                },
            },
        });
        expect(selectContractTermPlans(withUnitForm).units[0]?.plan?.formMonths).toBe('9');
        expect(selectContractTermPlans(withUnitForm).units[1]?.plan?.formMonths).toBeNull();
    });
});
