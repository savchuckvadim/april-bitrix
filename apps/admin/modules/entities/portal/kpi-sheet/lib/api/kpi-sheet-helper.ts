import { customAxios } from '@workspace/nest-admin-api';
import type {
    KpiSheetCheckResult,
    KpiSheetPeriod,
    KpiSheetPortalList,
    KpiSheetStatus,
    KpiSheetWriteRequest,
    KpiSheetWriteResult,
} from '../../model';

const BASE = '/api/admin/kpi-sheet';

/**
 * Запись KPI в Google-таблицу клиента (бэк admin: `KpiSheetAdminController`)
 * — пути руками поверх общего `customAxios`, он снимает конверт ответа.
 * Сгенерированный клиент этих ручек ещё не знает.
 */
export class KpiSheetHelper {
    status(period: KpiSheetPeriod): Promise<KpiSheetStatus> {
        return customAxios<KpiSheetStatus>({
            url: `${BASE}/status`,
            method: 'GET',
            params: period,
        });
    }

    list(): Promise<KpiSheetPortalList> {
        return customAxios<KpiSheetPortalList>({
            url: `${BASE}/list`,
            method: 'GET',
        });
    }

    check(domain: string): Promise<KpiSheetCheckResult> {
        return customAxios<KpiSheetCheckResult>({
            url: `${BASE}/check`,
            method: 'POST',
            data: { domain },
        });
    }

    write(request: KpiSheetWriteRequest): Promise<KpiSheetWriteResult> {
        return customAxios<KpiSheetWriteResult>({
            url: `${BASE}/write`,
            method: 'POST',
            data: request,
        });
    }
}
