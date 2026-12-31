import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { complectVariantActions, complectVariantReducer } from '../../../complect-variant/model/ComplectVariantSlice';
import { COMPLECT_MODE, type ComplectMode } from '../../../complect-variant/model/dto';
import { recordOf, snapshotRowsOf } from '../../../offer-document/lib/__fixtures__/variant-records';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    withVariantsRefused,
} from '../../../offer-document/lib/__fixtures__/variants-state';
import type { RowSet } from '../../../row-set';
import { contractDocumentActions, contractDocumentReducer } from '../../model/ContractDocumentSlice';
import { generalOf } from '../__fixtures__/contract-general';
import { withTemplateAnswer, withTemplateChecking, withTemplateFailure } from '../__fixtures__/contract-templates-state';
import { OPEN_VARIANT_ID, OTHER_VARIANT_ID, unitItems, withReadyForms } from '../__fixtures__/contract-units-state';
import {
    SPECIFICATION_LOADING_REASON,
    TEMPLATE_CHECKING_REASON,
    commonContractBlocker,
    separateContractsBlocker,
    singleContractBlocker,
    unitContractBlocker,
} from '../select-contract-blocker';
import { VARIANTS_UNKNOWN_NOTE, selectVariantsUnknownNote } from '../select-contract-layout';
import { VARIANTS_FAILED_BLOCKER, selectContractVariantsSettled } from '../select-contract-units';
import { SPECIFICATIONS_LOADING_REASON } from '../unit-form-blocker.util';

/** Почему кнопка договора неактивна: у каждой раскладки экрана своя проверка. */

/** Два варианта: открытый «Бухгалтеру» с живым набором и «Юристу» из слепка. Спецификации не загружены. */
const stateOf = (mode: ComplectMode, open: RowSet = oneGarantGeneral(), other: RowSet = oneGarantGeneral()): RootState =>
    rootStateWithVariants(
        [recordOf(1, OPEN_VARIANT_ID, 'buh'), recordOf(2, OTHER_VARIANT_ID, 'buh', snapshotRowsOf(other))],
        unitItems,
        open,
        { mode, openVariantSmartId: OPEN_VARIANT_ID },
    );

const commonState = (open?: RowSet, other?: RowSet): RootState =>
    withReadyForms(stateOf(COMPLECT_MODE.single_contract, open, other));

const withDocument = (
    state: RootState,
    ...actions: Parameters<typeof contractDocumentReducer>[1][]
): RootState => ({ ...state, contractDocument: actions.reduce(contractDocumentReducer, state.contractDocument) });

const formFailed = (state: RootState): RootState =>
    withDocument(
        state,
        contractDocumentActions.unitFormFailed({ key: String(OTHER_VARIANT_ID), error: 'бэк недоступен' }),
    );

const withoutProvider = (state: RootState): RootState => ({
    ...state,
    documentProvider: { ...state.documentProvider, current: null },
});

const FORM_FAILED = 'Спецификация варианта «Юристу» не загрузилась: нажмите «Повторить» в его карточке';

describe('договор по открытой сборке', () => {
    const state = stateOf(COMPLECT_MODE.compare);

    it('спецификацию ждёт: до ответа бэка в договор ушли бы строки прежней сборки', () => {
        expect(singleContractBlocker(state)).toBe(SPECIFICATION_LOADING_REASON);
        expect(singleContractBlocker(withDocument(state, contractDocumentActions.formLoading()))).toBe(
            SPECIFICATION_LOADING_REASON,
        );
        expect(singleContractBlocker(withReadyForms(state))).toBeNull();
    });

    it('спецификация не загрузилась: договор собрать можно, пустые места заполнит бэк', () => {
        expect(singleContractBlocker(withDocument(state, contractDocumentActions.formFailed('сбой')))).toBeNull();
    });

    it('сборка изменилась на экране: кнопка снова ждёт', () => {
        const stale = withDocument(withReadyForms(state), contractDocumentActions.formStale());
        expect(singleContractBlocker(stale)).toBe(SPECIFICATION_LOADING_REASON);
    });

    it('причина самой сборки главнее', () => {
        expect(singleContractBlocker(withoutProvider(state))).toBe('Выберите поставщика');
    });
});

describe('отдельные договоры вариантов', () => {
    const state = stateOf(COMPLECT_MODE.multi_contract);
    const unit = { key: String(OTHER_VARIANT_ID), title: 'Юристу' };

    it('спецификации ещё не запрошены или загружаются: ждут и все договоры, и договор варианта', () => {
        expect(separateContractsBlocker(state)).toBe(SPECIFICATIONS_LOADING_REASON);
        expect(unitContractBlocker(state, unit)).toBe('Спецификация варианта «Юристу» ещё загружается');
    });

    it('спецификации готовы: можно', () => {
        const ready = withReadyForms(state);
        expect(separateContractsBlocker(ready)).toBeNull();
        expect(unitContractBlocker(ready, unit)).toBeNull();
    });

    it('у одного варианта сбой: он назван, договор другого доступен', () => {
        const failed = formFailed(withReadyForms(state));
        expect(separateContractsBlocker(failed)).toBe(FORM_FAILED);
        expect(unitContractBlocker(failed, unit)).toBe(FORM_FAILED);
        expect(unitContractBlocker(failed, { key: String(OPEN_VARIANT_ID), title: 'Бухгалтеру' })).toBeNull();
    });
});

describe('общий договор на все варианты', () => {
    it('спецификации готовы, условия совпали, шаблон отвечен: можно', () => {
        expect(commonContractBlocker(withTemplateAnswer(commonState(), { supportsSpecifications: true }))).toBeNull();
    });

    it('спецификации загружаются или устарели: кнопка ждёт', () => {
        expect(commonContractBlocker(stateOf(COMPLECT_MODE.single_contract))).toBe(SPECIFICATIONS_LOADING_REASON);
        const stale = withDocument(commonState(), contractDocumentActions.formStale());
        expect(commonContractBlocker(stale)).toBe(SPECIFICATIONS_LOADING_REASON);
    });

    it('спецификация варианта не загрузилась: назван вариант и что сделать', () => {
        expect(commonContractBlocker(formFailed(commonState()))).toBe(FORM_FAILED);
    });

    it('шаблон проверяется: кнопка ждёт ответа', () => {
        expect(commonContractBlocker(withTemplateChecking(commonState()))).toBe(TEMPLATE_CHECKING_REASON);
    });

    it('спросить о шаблоне не удалось: кнопка доступна, откажет бэк', () => {
        expect(commonContractBlocker(withTemplateFailure(commonState(), 'нет связи'))).toBeNull();
    });

    it('у вариантов разные виды договора: названы оба', () => {
        const blocker = commonContractBlocker(commonState(oneGarantGeneral(), generalOf('internet', 12)));
        expect(blocker).toContain('У вариантов разные виды договора');
        expect(blocker).toContain('«Бухгалтеру»');
        expect(blocker).toContain('«Юристу»');
    });

    it('у услуг разное количество месяцев: названо у каждого', () => {
        expect(commonContractBlocker(commonState(generalOf('internet', 6), generalOf('internet', 12)))).toContain(
            'У вариантов разное число месяцев: «Бухгалтеру» 6, «Юристу» 12.',
        );
    });

    it('у вариантов разное число лицензий на один срок: собрать можно', () => {
        expect(commonContractBlocker(commonState(generalOf('licYear', 1), generalOf('licYear', 3)))).toBeNull();
    });

    it('причина самого экрана главнее: поставщик не выбран', () => {
        expect(commonContractBlocker(withoutProvider(commonState()))).toBe('Выберите поставщика');
    });
});

describe('варианты ещё загружаются', () => {
    /** Настройки сделки и записи вариантов пришли с бэка, стадии из Битрикса ещё в пути. */
    const withStagesLoading = (state: RootState): RootState => {
        const { records, composition } = state.complectVariant;
        return {
            ...state,
            complectVariant: [
                complectVariantActions.loading(),
                complectVariantActions.loaded({ records, composition }),
            ].reduce(complectVariantReducer, state.complectVariant),
        };
    };

    it('в сделке выбран открытый вариант: договор не ждёт Битрикс', () => {
        const state = withStagesLoading(stateOf(COMPLECT_MODE.compare));
        expect(state.complectVariant.itemsStatus).toBe('loading');
        expect(selectContractVariantsSettled(state)).toBe(true);
        expect(singleContractBlocker(withReadyForms(state))).toBeNull();
    });

    it('варианты продаются вместе: без стадий неизвестно, кто идёт в договор', () => {
        for (const mode of [COMPLECT_MODE.single_contract, COMPLECT_MODE.multi_contract]) {
            const state = withStagesLoading(stateOf(mode));
            expect(selectContractVariantsSettled(state)).toBe(false);
            expect(separateContractsBlocker(state)).toBe('Варианты ещё загружаются');
        }
    });

    it('настройки сделки ещё не пришли: режим неизвестен, спецификацию запрашивать рано', () => {
        const base = stateOf(COMPLECT_MODE.compare);
        const state = {
            ...base,
            complectVariant: complectVariantReducer(base.complectVariant, complectVariantActions.loading()),
        };
        expect(selectContractVariantsSettled(state)).toBe(false);
    });
});

describe('варианты не загрузились', () => {
    /** Сбой списка: записи скрыты, настройки сделки остались такими, какими успели прийти. */
    const withVariantsFailure = (state: RootState): RootState => ({
        ...state,
        complectVariant: complectVariantReducer(state.complectVariant, complectVariantActions.failed('нет связи')),
    });

    it('в сделке выбраны все варианты: договор по одной сборке не собирается', () => {
        for (const mode of [COMPLECT_MODE.single_contract, COMPLECT_MODE.multi_contract]) {
            const failed = withVariantsFailure(withReadyForms(stateOf(mode)));
            expect(singleContractBlocker(failed)).toBe(VARIANTS_FAILED_BLOCKER);
            expect(selectVariantsUnknownNote(failed)).toBeNull();
        }
    });

    it('в сделке выбран только открытый вариант: договору список не нужен', () => {
        const failed = withVariantsFailure(withReadyForms(stateOf(COMPLECT_MODE.compare)));
        expect(singleContractBlocker(failed)).toBeNull();
        expect(selectVariantsUnknownNote(failed)).toBeNull();
    });

    it('настройки сделки тоже не пришли: договор доступен, менеджер предупреждён', () => {
        const refused = withVariantsRefused(withReadyForms(stateOf(COMPLECT_MODE.compare)));
        expect(singleContractBlocker(refused)).toBeNull();
        expect(selectVariantsUnknownNote(refused)).toBe(VARIANTS_UNKNOWN_NOTE);
    });

    it('список грузится ещё раз, а проданы все варианты: договор по одной сборке ждёт', () => {
        for (const mode of [COMPLECT_MODE.single_contract, COMPLECT_MODE.multi_contract]) {
            const failed = withVariantsFailure(withReadyForms(stateOf(mode)));
            const reloading = {
                ...failed,
                complectVariant: complectVariantReducer(failed.complectVariant, complectVariantActions.loading()),
            };
            expect(singleContractBlocker(reloading)).toBe('Варианты ещё загружаются');
        }
    });

    it('варианты на месте: предупреждения нет', () => {
        expect(selectVariantsUnknownNote(stateOf(COMPLECT_MODE.compare))).toBeNull();
    });
});
