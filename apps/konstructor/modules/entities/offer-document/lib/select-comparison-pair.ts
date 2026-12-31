import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import {
    selectUnclosedVariants,
    selectVariantRecords,
    selectVariantStageOf,
    selectVariantStagesLoading,
} from '../../complect-variant';
import { hasSetComposition } from '../../document-payload';
import { createSet, type RowSet } from '../../row-set';
import { buildVariantEntries, type VariantsPayloadInput } from './build-variants-payload';
import { selectProviderWithTax } from './select-variants-input';

/**
 * Что сравнивает таблица КП: `set` — общий набор и набор для сравнения открытой
 * сборки, `variant` — открытый вариант и второй вариант сделки.
 */
export type ComparisonPairKind = 'set' | 'variant';

export interface ComparisonPair {
    kind: ComparisonPairKind;
    /** Общий набор открытой сборки: левая колонка */
    general: RowSet;
    /** Правая колонка; второй вариант приведён к виду набора для сравнения */
    alternative: RowSet;
}

/** Таблица сравнивает два наполнения, поэтому вариантов в сделке должно быть ровно два */
const COMPARED_VARIANTS = 2;

/** Ключ набора, под которым второй вариант входит в КП */
const VARIANT_SET_ID = 'comparison_variant';

/** Второй вариант собирается из своей записи: открытой сборки у этого входа нет */
const NO_OPEN_BUILD: Pick<VariantsPayloadInput, 'openVariantSmartId' | 'live'> = {
    openVariantSmartId: null,
    live: { general: createSet('general', 'general'), alternative: [] },
};

/**
 * Общий набор варианта в виде набора для сравнения: у таких наборов главной
 * строки нет, по виду набора бэк относит строки к «для сравнения».
 */
const toComparisonSet = (general: RowSet): RowSet => ({
    ...general,
    id: VARIANT_SET_ID,
    kind: 'alternative',
    rows: general.rows.map(row => ({
        ...row,
        setId: VARIANT_SET_ID,
        role: row.role === 'main' ? 'comparison' : row.role,
    })),
});

/**
 * Второй вариант сделки, когда незакрытых вариантов ровно два и один из них
 * открыт. Стадии ещё загружаются — кто закрыт, неизвестно: null.
 */
const selectSecondVariantRecord = createSelector(
    [
        (state: RootState) => selectVariantRecords(state),
        (state: RootState) => selectVariantStageOf(state),
        (state: RootState) => state.complectVariant.openVariantSmartId,
        (state: RootState) => selectVariantStagesLoading(state),
    ],
    (records, stageOf, openVariantSmartId, areStagesLoading) => {
        if (areStagesLoading || openVariantSmartId === null) return null;
        const unclosed = selectUnclosedVariants(records, stageOf);
        const others = unclosed.filter(record => record.variantSmartId !== openVariantSmartId);
        const isPair = unclosed.length === COMPARED_VARIANTS && others.length === 1;
        return isPair ? (others[0] ?? null) : null;
    },
);

/**
 * Общий набор второго варианта; у варианта есть свои наборы для сравнения или
 * собрать его нельзя — null. Слепок разбирается только при смене записи,
 * каталога или налога поставщика: правка строк на экране его не перечитывает.
 */
const selectSecondVariantSet = createSelector(
    [
        (state: RootState) => selectCatalog(state),
        selectSecondVariantRecord,
        (state: RootState) => state.complectVariant.items,
        selectProviderWithTax,
    ],
    (catalog, record, items, providerWithTax): RowSet | null => {
        if (!record) return null;
        const { entries } = buildVariantEntries({
            ...NO_OPEN_BUILD,
            catalog,
            participants: [record],
            items,
            providerWithTax,
        });
        const [entry] = entries;
        return entry && entry.alternative.length === 0 ? toComparisonSet(entry.general) : null;
    },
);

/**
 * Два наполнения, которые КП может сравнить таблицей. Пара есть в двух случаях:
 * в сборке один набор для сравнения, либо наборов для сравнения нет ни у
 * открытого варианта, ни у второго, а вариантов ровно два. Наполнение должно
 * быть у обеих сторон. В остальных случаях сравнивать нечего или неясно, что с
 * чем: null, и настройки сравнения на экране нет.
 */
export const selectComparisonPair = createSelector(
    [
        (state: RootState) => state.rowSet.general,
        (state: RootState) => state.rowSet.alternative,
        selectSecondVariantSet,
    ],
    (general, alternatives, secondVariant): ComparisonPair | null => {
        if (!hasSetComposition(general)) return null;
        const [ownSet, ...rest] = alternatives;
        if (rest.length > 0) return null;
        const alternative = ownSet ?? secondVariant;
        if (!alternative || !hasSetComposition(alternative)) return null;
        return { kind: ownSet ? 'set' : 'variant', general, alternative };
    },
);
