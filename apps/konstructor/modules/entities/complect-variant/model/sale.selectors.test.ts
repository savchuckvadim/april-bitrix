import { describe, expect, it } from 'vitest';
import { complectVariantActions, complectVariantReducer, type ComplectVariantState } from './ComplectVariantSlice';
import { COMPLECT_MODE, DEFAULT_COMPLECT_COMPOSITION, type ComplectMode, type ComplectVariantRecordDto } from './dto';
import { selectIsSaleLoading, selectIsSaleModeUnknown, selectIsSaleUnknown } from './sale.selectors';

const { loading, loaded, itemsLoaded, failed } = complectVariantActions;

const run = (...actions: Parameters<typeof complectVariantReducer>[1][]): ComplectVariantState =>
    actions.reduce(complectVariantReducer, complectVariantReducer(undefined, { type: '@@init' }));

const record = { id: 1, variantSmartId: 11 } as ComplectVariantRecordDto;
/** Наша база ответила: список и настройки сделки с этим режимом (null — настройки не заданы). */
const answered = (mode: ComplectMode | null) =>
    loaded({ records: [record], composition: mode && { ...DEFAULT_COMPLECT_COMPOSITION, mode } });

const { compare, single_contract: single, multi_contract: multi } = COMPLECT_MODE;

const answerOf = (complectVariant: ComplectVariantState) => ({
    isModeUnknown: selectIsSaleModeUnknown({ complectVariant }),
    isLoading: selectIsSaleLoading({ complectVariant }),
    isUnknown: selectIsSaleUnknown({ complectVariant }),
});
const KNOWN = { isModeUnknown: false, isLoading: false, isUnknown: false };
const LOADING = { ...KNOWN, isLoading: true };
const UNKNOWN = { ...KNOWN, isUnknown: true };

describe('что продаётся: режим сделки ещё не прочитан', () => {
    it.each([
        ['список не запрашивали: на портале нет смарта', run(), KNOWN],
        ['первая загрузка идёт', run(loading()), { ...LOADING, isModeUnknown: true }],
        ['отказал Битрикс, наша база ещё думает', run(loading(), failed('нет связи')), { ...UNKNOWN, isModeUnknown: true }],
        ['неудача, грузим ещё раз', run(loading(), failed('нет связи'), loading()), { ...LOADING, isModeUnknown: true }],
    ])('%s', (_name, state, expected) => {
        expect(answerOf(state)).toEqual(expected);
    });
});

describe('что продаётся: режим сделки известен', () => {
    it.each([compare, null])('продаётся открытый вариант (%s): списка и стадий не ждём', mode => {
        expect(answerOf(run(loading(), answered(mode)))).toEqual(KNOWN);
        expect(answerOf(run(loading(), answered(mode), failed('Битрикс не отвечает')))).toEqual(KNOWN);
        expect(answerOf(run(loading(), answered(mode), itemsLoaded([]), loading()))).toEqual(KNOWN);
    });

    it.each([single, multi])('варианты продаются вместе (%s): нужны и список, и стадии', mode => {
        expect(answerOf(run(loading(), answered(mode)))).toEqual(LOADING);
        expect(answerOf(run(loading(), answered(mode), itemsLoaded([])))).toEqual(KNOWN);
        expect(answerOf(run(loading(), answered(mode), failed('Битрикс не отвечает')))).toEqual(UNKNOWN);
        // после отказа список пуст: пока он грузится ещё раз, это не «вариантов нет»
        expect(answerOf(run(loading(), answered(mode), failed('Битрикс не отвечает'), loading()))).toEqual(LOADING);
    });
});
