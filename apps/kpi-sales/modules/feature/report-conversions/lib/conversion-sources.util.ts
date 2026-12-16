import {
    combineReportSourceStatuses,
    type ReportSourceStatus,
} from '@/modules/feature/report-flow/lib/report-source-status.util';
import type { RatingDataset } from '@/modules/feature/report-rating';
import type { ConversionScope } from '../model/conversion.types';

/** Готовность событий и звонков (см. ReportSourceStatus). */
export interface ConversionSourceStatuses {
    events: ReportSourceStatus;
    callings: ReportSourceStatus;
}

/**
 * Готовность данных конверсий scope: kpi — события, callings — звонки,
 * merged — оба сразу. Объединённая цепочка на половине данных считала бы
 * шаги между оставшимися показателями — проценты были бы чужими.
 */
export const conversionSourcesStatus = (
    scope: ConversionScope,
    statuses: ConversionSourceStatuses,
): ReportSourceStatus => {
    switch (scope) {
        case 'kpi':
            return statuses.events;
        case 'callings':
            return statuses.callings;
        case 'merged':
            return combineReportSourceStatuses([
                statuses.events,
                statuses.callings,
            ]);
    }
};

/** Пустой датасет: данных scope ещё нет — конверсий не считаем. */
export const EMPTY_CONVERSION_DATASET: RatingDataset = {
    actions: [],
    rows: [],
};
