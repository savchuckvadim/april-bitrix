import {
    combineReportSourceStatuses,
    type ReportSourceStatus,
} from '@/modules/feature/report-flow/lib/report-source-status.util';
import type { RatingDataset } from '@/modules/feature/report-rating';
import { isCallingBucketId } from '@/modules/shared/lib/indicator-labels';
import type { ConversionScope } from '../model/conversion.types';

/** Готовность событий и звонков (см. ReportSourceStatus). */
export interface ConversionSourceStatuses {
    events: ReportSourceStatus;
    callings: ReportSourceStatus;
}

/**
 * В цепочке есть звонковые показатели (бакеты длительности — коды
 * 'all', '30', '60', …). Цепочка по умолчанию [call_done, presentation_done,
 * ev_success_done] звонков не читает: call_done в объединённом отчёте
 * исключён, остаётся шаг «презентация → продажа» по событиям.
 */
export const chainUsesCallings = (codes: readonly string[]): boolean =>
    codes.some(isCallingBucketId);

/**
 * Готовность данных конверсий scope по цепочке: kpi — события, callings —
 * звонки, merged — события, а звонки только если цепочка их читает.
 * Объединённая цепочка со звонковыми шагами на половине данных считала бы
 * шаги между оставшимися показателями — проценты были бы чужими; цепочка
 * без звонков от них не зависит и ждать их не должна.
 */
export const conversionSourcesStatus = (
    scope: ConversionScope,
    statuses: ConversionSourceStatuses,
    codes: readonly string[],
): ReportSourceStatus => {
    switch (scope) {
        case 'kpi':
            return statuses.events;
        case 'callings':
            return statuses.callings;
        case 'merged':
            return chainUsesCallings(codes)
                ? combineReportSourceStatuses([
                      statuses.events,
                      statuses.callings,
                  ])
                : statuses.events;
    }
};

/** Пустой датасет: данных scope ещё нет — конверсий не считаем. */
export const EMPTY_CONVERSION_DATASET: RatingDataset = {
    actions: [],
    rows: [],
};
