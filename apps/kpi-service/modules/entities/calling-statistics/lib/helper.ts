import type { BXUserDto } from '@workspace/nest-kpi-report-sales-api';
import type { ReportRequest } from '../../report/model/types/report/report-request.type';
import type { ReportCallingData } from '../type/calling-type';
import { CallingStatisticsHelper } from './api/calling-statistics-helper';
import { waitCallingStatistics } from './wait-calling-statistics.util';

const callingStatisticsHelper = new CallingStatisticsHelper();

/** Статистика звонков отдела за период; null — получить не удалось. */
export const fetchCallingStatistics = async ({
    domain,
    filters,
}: ReportRequest): Promise<ReportCallingData[] | null> => {
    try {
        const items = await waitCallingStatistics({
            request: forceRefresh =>
                callingStatisticsHelper.getStatistics({
                    domain,
                    filters: {
                        departament:
                            filters.departament as unknown as BXUserDto[],
                        dateFrom: filters.dateFrom,
                        dateTo: filters.dateTo,
                    },
                    mode: 'queue',
                    ...(forceRefresh ? { forceRefresh } : {}),
                }),
        });
        return items as unknown as ReportCallingData[];
    } catch (error) {
        console.error('Статистика звонков не получена:', error);
        return null;
    }
};
