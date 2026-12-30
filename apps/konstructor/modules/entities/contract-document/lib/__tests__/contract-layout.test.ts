import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE, type ComplectMode } from '../../../complect-variant/model/dto';
import { recordOf, snapshotRowsOf } from '../../../offer-document/lib/__fixtures__/variant-records';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    twoGarantGeneral,
} from '../../../offer-document/lib/__fixtures__/variants-state';
import type { RowSet } from '../../../row-set';
import { generalOf } from '../__fixtures__/contract-general';
import { withTemplateAnswer, withTemplateChecking, withTemplateFailure } from '../__fixtures__/contract-templates-state';
import { OPEN_VARIANT_ID, OTHER_VARIANT_ID, unitItems } from '../__fixtures__/contract-units-state';
import {
    TEMPLATE_WITHOUT_SPECIFICATIONS_NOTE,
    selectCommonTemplateError,
    selectContractLayout,
    selectSeparateContractsNote,
} from '../select-contract-layout';
import { contractTemplateScopesOf, isPrintedByGarant } from '../select-contract-template';

/** Сколько договоров делает экран: решают режим сделки и разметка шаблона. */

/** Два варианта: открытый с живым набором и второй из слепка. */
const stateOf = (mode: ComplectMode, open: RowSet = oneGarantGeneral(), other: RowSet = oneGarantGeneral()): RootState =>
    rootStateWithVariants(
        [recordOf(1, OPEN_VARIANT_ID, 'buh'), recordOf(2, OTHER_VARIANT_ID, 'buh', snapshotRowsOf(other))],
        unitItems,
        open,
        { mode, openVariantSmartId: OPEN_VARIANT_ID },
    );

const commonState = (open?: RowSet, other?: RowSet) => stateOf(COMPLECT_MODE.single_contract, open, other);

const withoutProvider = (state: RootState): RootState => ({
    ...state,
    documentProvider: { ...state.documentProvider, current: null },
});

describe('раскладка экрана договора', () => {
    it('«Только открытый вариант»: один договор по открытой сборке', () => {
        expect(selectContractLayout(stateOf(COMPLECT_MODE.compare))).toBe('single');
    });

    it('«Каждому свой договор»: договоры отдельные, даже если шаблон печатает несколько спецификаций', () => {
        const state = stateOf(COMPLECT_MODE.multi_contract, twoGarantGeneral());
        expect(selectContractLayout(withTemplateAnswer(state, { supportsSpecifications: true }))).toBe('separate');
    });

    it('«Одним договором» и размеченный шаблон: договор общий', () => {
        expect(selectContractLayout(withTemplateAnswer(commonState(), { supportsSpecifications: true }))).toBe('common');
    });

    it('«Одним договором», а шаблон на один комплект: договоры отдельные, причина названа', () => {
        const state = withTemplateAnswer(commonState(), { supportsSpecifications: false });
        expect(selectContractLayout(state)).toBe('separate');
        expect(selectSeparateContractsNote(state)).toBe(TEMPLATE_WITHOUT_SPECIFICATIONS_NOTE);
    });

    it('ответа о шаблоне ещё нет или спросить не удалось: договор общий, решает бэк', () => {
        for (const state of [
            commonState(),
            withTemplateChecking(commonState()),
            withTemplateFailure(commonState(), 'нет связи'),
        ]) {
            expect(selectContractLayout(state)).toBe('common');
            expect(selectSeparateContractsNote(state)).toBeNull();
        }
    });

    it('«Каждому свой договор»: пояснять нечего, так выбрано', () => {
        expect(selectSeparateContractsNote(stateOf(COMPLECT_MODE.multi_contract))).toBeNull();
    });

    it('шаблон проверить не удалось: причина показана у общего договора и только у него', () => {
        const failed = withTemplateFailure(commonState(), 'Шаблон договора не найден');
        expect(selectCommonTemplateError(failed)).toBe('Шаблон договора не найден');
        expect(selectCommonTemplateError(commonState())).toBeNull();
        const separate = withTemplateFailure(stateOf(COMPLECT_MODE.multi_contract, twoGarantGeneral()), 'нет связи');
        expect(selectCommonTemplateError(separate)).toBeNull();
    });
});

describe('какие шаблоны экран спрашивает', () => {
    it('в открытой сборке один Гарант: разметка договору безразлична, запросов нет', () => {
        expect(contractTemplateScopesOf(stateOf(COMPLECT_MODE.compare))).toEqual([]);
    });

    it('в открытой сборке несколько Гарантов: шаблон её договора', () => {
        const scopes = contractTemplateScopesOf(stateOf(COMPLECT_MODE.compare, twoGarantGeneral()));
        expect(scopes).toEqual([
            { domain: 'gsr.bitrix24.ru', providerId: 1, contractType: 'abon', clientType: 'org', supplyType: 'internet' },
        ]);
    });

    it('общий договор: шаблон один, по первому варианту', () => {
        const scopes = contractTemplateScopesOf(commonState(generalOf('internet', 12), oneGarantGeneral()));
        expect(scopes.map(scope => scope.contractType)).toEqual(['service']);
    });

    it('в общем договоре вариант с несколькими Гарантами: его шаблон спрошен на случай раздельных договоров', () => {
        const scopes = contractTemplateScopesOf(commonState(generalOf('internet', 12), twoGarantGeneral()));
        expect(scopes.map(scope => scope.contractType)).toEqual(['service', 'abon']);
        expect(contractTemplateScopesOf(commonState(twoGarantGeneral(), twoGarantGeneral()))).toHaveLength(1);
    });

    it('отдельные договоры: только варианты с несколькими Гарантами, одинаковый шаблон один раз', () => {
        expect(contractTemplateScopesOf(stateOf(COMPLECT_MODE.multi_contract))).toEqual([]);
        const onlySecond = stateOf(COMPLECT_MODE.multi_contract, oneGarantGeneral(), twoGarantGeneral());
        expect(contractTemplateScopesOf(onlySecond)).toHaveLength(1);
        const both = stateOf(COMPLECT_MODE.multi_contract, twoGarantGeneral(), twoGarantGeneral());
        expect(contractTemplateScopesOf(both)).toHaveLength(1);
    });

    it('поставщик не выбран: спрашивать рано', () => {
        expect(contractTemplateScopesOf(withoutProvider(commonState()))).toEqual([]);
    });
});

describe('договор печатает каждого Гаранта своим блоком', () => {
    const open = twoGarantGeneral();
    const state = stateOf(COMPLECT_MODE.compare, open);

    it('несколько Гарантов и размеченный шаблон', () => {
        expect(isPrintedByGarant(withTemplateAnswer(state, { supportsGarants: true }), open)).toBe(true);
    });

    it('шаблон без разметки или ответа ещё нет: правки спецификации действуют как раньше', () => {
        expect(isPrintedByGarant(withTemplateAnswer(state, { supportsGarants: false }), open)).toBe(false);
        expect(isPrintedByGarant(state, open)).toBe(false);
    });

    it('Гарант один: разметка ничего не меняет', () => {
        const single = oneGarantGeneral();
        const answered = withTemplateAnswer(state, { supportsGarants: true });
        expect(isPrintedByGarant(answered, single)).toBe(false);
    });
});
