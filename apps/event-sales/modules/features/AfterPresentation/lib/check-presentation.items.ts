import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/event-sales-flow';

import type { CheckPresentationItem } from '../type/check-presentation-type';

/**
 * Пункты формы по порядку. Задан список id — только они: окно «Осталось
 * заполнить» показывает пункты, пустые в момент его открытия (снимок
 * `getMissingRequiredIds`), а не всю форму.
 *
 * Фильтр — по переданному списку, а не по живой заполненности: пункт,
 * заполненный в окне, остаётся на месте, и поле не размонтируется под
 * пальцами на первой набранной букве.
 */
export const pickReportItems = (
    items: readonly CheckPresentationItem[],
    onlyIds?: readonly string[],
): CheckPresentationItem[] => {
    const only = onlyIds ? new Set(onlyIds) : null;
    return [...items]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .filter(item => !only || only.has(item.id));
};

/**
 * Под полем пункта «С какой системой работает» — блок «Конкуренты»
 * (выбор конкурентов и их сроки): он отвечает на те же вопросы пункта.
 */
export const isConcurentsItem = (item: CheckPresentationItem): boolean =>
    item.code === PBX_SALES_EVENT_FIELD_CODES.op_5k_competitor;
