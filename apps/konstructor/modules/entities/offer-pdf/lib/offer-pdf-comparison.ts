import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import {
    buildAlternativeComplects,
    buildComplectsComparison,
    toDocRows,
    toDocRowSets,
    type DocComplectsFields,
} from '../../document-payload';
import { selectComparisonPair, type ComparisonPairKind } from '../../offer-document';
import type { OfferPdfGenerateRequest } from '../model/types';

/** Переключатель «Таблица сравнения комплектов» в настройках PDF-КП: подпись */
export const COMPLECTS_COMPARISON_FIELD = {
    id: 'offer-pdf-complects-comparison',
    label: 'Таблица сравнения комплектов',
} as const;

const COMPARISON_HINT = 'Блоки двух комплектов друг напротив друга, серым закрашено то, чего в комплекте нет.';

/** Пояснение под переключателем: что с чем сравнится и что ещё появится в КП */
export const COMPLECTS_COMPARISON_HINTS: Readonly<Record<ComparisonPairKind, string>> = {
    set: `${COMPARISON_HINT} Под таблицей наполнение каждого.`,
    variant: `${COMPARISON_HINT} Второй вариант сделки войдёт в это КП с ценой и наполнением.`,
};

/**
 * Поля запроса КП для таблицы сравнения. `rows` и `sets` есть, только когда
 * сравнивается второй вариант сделки: он входит в это КП набором для сравнения.
 */
export type OfferPdfComparisonFields = Pick<DocComplectsFields, 'complectsComparison' | 'alternativeComplects'> &
    Partial<Pick<OfferPdfGenerateRequest, 'rows' | 'sets'>>;

/**
 * Таблица сравнения в запросе КП: две стороны и наполнение второго комплекта
 * (описание каждого идёт под таблицей). Второй вариант сделки добавляется к
 * строкам и наборам этого КП набором для сравнения, поэтому его цена и
 * наполнение печатаются обычным путём. Настройка выключена или сравнивать
 * нечего (selectComparisonPair) — пустой объект.
 */
export const offerPdfComparisonFields = (state: RootState, enabled: boolean): OfferPdfComparisonFields => {
    const pair = enabled ? selectComparisonPair(state) : null;
    if (!pair) return {};
    const catalog = selectCatalog(state);
    const { kind, general, alternative } = pair;
    const complectsComparison = buildComplectsComparison(catalog, general, alternative);
    if (!complectsComparison) return {};
    const alternatives = [alternative];
    return {
        complectsComparison,
        alternativeComplects: buildAlternativeComplects(catalog, alternatives),
        ...(kind === 'variant'
            ? {
                  rows: toDocRows(catalog, general, alternatives),
                  sets: toDocRowSets(catalog, general, alternatives),
              }
            : {}),
    };
};
