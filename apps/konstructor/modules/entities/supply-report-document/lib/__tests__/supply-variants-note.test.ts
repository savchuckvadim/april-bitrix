import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { complectVariantActions, complectVariantReducer } from '../../../complect-variant/model/ComplectVariantSlice';
import { COMPLECT_MODE, DEFAULT_COMPLECT_COMPOSITION, type ComplectMode } from '../../../complect-variant/model/dto';
import {
    OPEN_VARIANT_ID,
    OTHER_VARIANT_ID,
    twoVariantRecords,
    unitItems,
} from '../../../contract-document/lib/__fixtures__/contract-units-state';
import { recordOf } from '../../../offer-document/lib/__fixtures__/variant-records';
import {
    rootStateWithVariants,
    withVariantsRefused,
    withVariantsRequested,
} from '../../../offer-document/lib/__fixtures__/variants-state';
import { withPendingVariant } from '../__fixtures__/pending-variant';
import { withSupplyProcess } from '../__fixtures__/supply-process';
import { REPORT_VARIANTS_FAILED_BLOCKER, supplyReportBlocker } from '../supply-report-checks';
import {
    REPORT_NEW_VARIANT_BLOCKER,
    REPORT_VARIANT_LINK_NOTE,
    newVariantBlocker,
    selectReportVariantsNote,
} from '../supply-variants-note';

/** Что из вариантов сделки в отчёт не войдёт: предупреждение у кнопки или отказ. */

const { compare, multi_contract: together } = COMPLECT_MODE;

const saleOf = (mode: ComplectMode, openVariantSmartId: number | null, records = twoVariantRecords()): RootState =>
    rootStateWithVariants(records, unitItems, undefined, { mode, openVariantSmartId });

describe('сборка на экране стоит отдельно от проданных вариантов', () => {
    it('открытый вариант продаётся вместе с другими: предупреждать не о чем', () => {
        expect(selectReportVariantsNote(saleOf(together, OPEN_VARIANT_ID))).toBeNull();
        expect(selectReportVariantsNote(saleOf(compare, OPEN_VARIANT_ID))).toBeNull();
    });

    it('у сборки нет варианта, продаются два других: названы они', () => {
        const note = selectReportVariantsNote(saleOf(together, null));

        expect(note).toContain('В отчёт идут варианты: «Бухгалтеру», «Юристу»');
        expect(note).toContain('выберите «Только открытый вариант»');
    });

    it('другой вариант один: отчёт по сборке на экране, вариант назван', () => {
        const note = selectReportVariantsNote(saleOf(together, null, [recordOf(2, OTHER_VARIANT_ID, 'ur')]));

        expect(note).toContain('Отчёт пойдёт по сборке на экране');
        expect(note).toContain('«Юристу»');
    });

    it('стадии ещё грузятся: участники неизвестны, кнопка и так закрыта', () => {
        const state = saleOf(together, null);
        const loading = { ...state, complectVariant: { ...state.complectVariant, itemsStatus: 'loading' as const } };

        expect(selectReportVariantsNote(loading)).toBeNull();
        expect(supplyReportBlocker(loading)).toBe('Варианты ещё загружаются');
    });

    it('список ещё загружается: режим сделки неизвестен, отчёт ждёт', () => {
        const state = saleOf(together, null, []);
        const loading = { ...state, complectVariant: { ...state.complectVariant, status: 'loading' as const } };

        expect(supplyReportBlocker(loading)).toBe('Варианты ещё загружаются');
    });
});

describe('варианты не загрузились', () => {
    const failed = (mode: ComplectMode, openVariantSmartId: number | null = OPEN_VARIANT_ID): RootState => {
        const state = saleOf(mode, openVariantSmartId);
        const complectVariant = [
            complectVariantActions.setComposition({ ...DEFAULT_COMPLECT_COMPOSITION, mode, openVariantSmartId }),
            complectVariantActions.failed('Битрикс не отвечает'),
        ].reduce(complectVariantReducer, state.complectVariant);
        return { ...state, complectVariant };
    };

    it('проданы все варианты: отчёт по одной сборке был бы неполным', () => {
        expect(supplyReportBlocker(failed(together))).toBe(REPORT_VARIANTS_FAILED_BLOCKER);
    });

    it('продаётся открытый вариант: отчёт доступен, поставка останется без ссылки на вариант', () => {
        expect(supplyReportBlocker(failed(compare))).toBeNull();
        expect(selectReportVariantsNote(failed(compare))).toBeNull();
        expect(selectReportVariantsNote(withSupplyProcess(failed(compare)))).toBe(REPORT_VARIANT_LINK_NOTE);
        expect(selectReportVariantsNote(withSupplyProcess(failed(compare, null)))).toBeNull();
    });

    it('режим сделки неизвестен: вместе могли быть проданы и другие варианты, отчёт закрыт', () => {
        const sale = withSupplyProcess(saleOf(compare, OPEN_VARIANT_ID));

        expect(supplyReportBlocker(withVariantsRequested(sale))).toBe('Варианты ещё загружаются');
        expect(supplyReportBlocker(withVariantsRefused(sale))).toBe(REPORT_VARIANTS_FAILED_BLOCKER);
        expect(selectReportVariantsNote(withVariantsRefused(sale))).toBeNull();
    });

    it('список грузится ещё раз: отчёт ждёт, обычный тоже, заявке нужна ссылка на открытый вариант', () => {
        const reloading = (mode: ComplectMode): RootState => {
            const state = failed(mode);
            return {
                ...state,
                complectVariant: complectVariantReducer(state.complectVariant, complectVariantActions.loading()),
            };
        };

        expect(supplyReportBlocker(reloading(together))).toBe('Варианты ещё загружаются');
        expect(supplyReportBlocker(reloading(compare))).toBe('Варианты ещё загружаются');
    });
});

describe('новый вариант, которого ещё нет в Битриксе', () => {
    const awaited = (mode: ComplectMode, records = twoVariantRecords()): RootState =>
        withPendingVariant(saleOf(mode, null, records));

    it('до нажатия молчим: вариант заведёт само формирование', () => {
        expect(selectReportVariantsNote(awaited(together))).toBeNull();
    });

    it('после нажатия варианта всё ещё нет: отчёт на все варианты вышел бы без него', () => {
        expect(newVariantBlocker(awaited(together))).toBe(REPORT_NEW_VARIANT_BLOCKER);
        expect(newVariantBlocker(awaited(compare))).toBeNull();
    });

    it('других вариантов нет: сборка на экране и есть вся продажа', () => {
        expect(newVariantBlocker(awaited(together, []))).toBeNull();
    });
});
