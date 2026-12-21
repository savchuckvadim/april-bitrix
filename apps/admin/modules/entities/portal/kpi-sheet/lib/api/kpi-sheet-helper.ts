import { customAxios } from '@workspace/nest-admin-api';
import { KPI_SHEET_CHECK_TIMEOUT_MS } from '../../consts/kpi-sheet.const';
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

    /** Синхронно ходит в Google с повторами — свой таймаут вместо общих 30 с. */
    check(domain: string): Promise<KpiSheetCheckResult> {
        return customAxios<KpiSheetCheckResult>({
            url: `${BASE}/check`,
            method: 'POST',
            data: { domain },
            timeout: KPI_SHEET_CHECK_TIMEOUT_MS,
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
