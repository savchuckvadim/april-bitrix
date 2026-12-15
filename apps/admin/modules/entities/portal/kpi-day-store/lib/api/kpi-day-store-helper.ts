import { customAxios } from '@workspace/nest-admin-api';
import type {
    KpiDayStoreJobsResult,
    KpiDayStorePeriod,
    KpiDayStoreResyncRequest,
    KpiDayStoreStatus,
} from '../../model';

const BASE = '/api/admin/kpi-day-store';

/**
 * Хранилище показателей KPI по дням (бэк admin: `KpiDayStoreAdminController`)
 * — пути руками поверх общего `customAxios`, он снимает конверт ответа.
 */
export class KpiDayStoreHelper {
    status(period: KpiDayStorePeriod): Promise<KpiDayStoreStatus> {
        return customAxios<KpiDayStoreStatus>({
            url: `${BASE}/status`,
            method: 'GET',
            params: period,
        });
    }

    backfill(period: KpiDayStorePeriod): Promise<KpiDayStoreJobsResult> {
        return customAxios<KpiDayStoreJobsResult>({
            url: `${BASE}/backfill`,
            method: 'POST',
            data: period,
        });
    }

    resync(request: KpiDayStoreResyncRequest): Promise<KpiDayStoreJobsResult> {
        return customAxios<KpiDayStoreJobsResult>({
            url: `${BASE}/resync`,
            method: 'POST',
            data: request,
        });
    }
}
