import { customAxios } from '@workspace/nest-admin-api';
import type {
    KpiTaskStoreReloadRequest,
    KpiTaskStoreReloadResult,
    KpiTaskStoreStatus,
} from '../../model';

const BASE = '/api/admin/kpi-task-store';

/**
 * Хранилище задач группы обзвона (бэк admin: `KpiTaskStoreAdminController`)
 * — пути руками поверх общего `customAxios`, он снимает конверт ответа.
 */
export class KpiTaskStoreHelper {
    status(domain: string): Promise<KpiTaskStoreStatus> {
        return customAxios<KpiTaskStoreStatus>({
            url: `${BASE}/status`,
            method: 'GET',
            params: { domain },
        });
    }

    reload(request: KpiTaskStoreReloadRequest): Promise<KpiTaskStoreReloadResult> {
        return customAxios<KpiTaskStoreReloadResult>({
            url: `${BASE}/reload`,
            method: 'POST',
            data: request,
        });
    }
}
