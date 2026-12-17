import { isKpiDetailCode } from '@/modules/shared/lib/kpi-tag-indicator-codes.util';

/**
 * Серии сводных графиков событий (все показатели сразу: по сотрудникам и
 * «Итого», легенда к ним). Подколонки — детализация «в т. ч.» своей базы:
 * отдельной серией они дублируют часть базового столбика, а при нескольких
 * признаках и разрезе по типу клиента легенда разрастается в разы. Поэтому
 * в сводных графиках их нет; в графике одного показателя (выбор из списка)
 * и в таблицах они остаются. Так же — колонки автоматических признаков
 * («Взято в работу», «На решение»).
 */
export const isSummaryChartCode = (innerCode: string): boolean =>
    !isKpiDetailCode(innerCode);

/** Показатели для сводного графика: без подколонок, порядок тот же. */
export const summaryChartKpis = <T extends { action: { innerCode: string } }>(
    kpis: readonly T[],
): T[] => kpis.filter(kpi => isSummaryChartCode(kpi.action.innerCode));
