import { customAxios } from '@workspace/nest-event-sales-api';
import { ensurePortalSession } from '@/modules/shared/bitrix-server-mode/lib/ensure-portal-session';
import type {
    KpiRecordTagsOptions,
    KpiRecordTagsSaveRequest,
    KpiRecordTagsSaveResult,
    KpiRecordTagsTarget,
} from '../kpi-record-tags.types';

const OPTIONS_URL = '/api/event-sales/kpi-record/tags/options';
const SAVE_URL = '/api/event-sales/kpi-record/tags/save';

/**
 * «Изменить признаки» — две ручки бэка event-sales под сессией портала
 * (enforce): права считаются по тому, кто правит. Без повторов: сохранение
 * пишет строки в Битрикс, повторяет его только человек кнопкой.
 */
export const fetchKpiRecordTagsOptions = async (
    target: KpiRecordTagsTarget,
): Promise<KpiRecordTagsOptions> => {
    await ensurePortalSession();
    return customAxios<KpiRecordTagsOptions>({
        url: OPTIONS_URL,
        method: 'POST',
        data: target,
    });
};

export const saveKpiRecordTags = async (
    request: KpiRecordTagsSaveRequest,
): Promise<KpiRecordTagsSaveResult> => {
    await ensurePortalSession();
    return customAxios<KpiRecordTagsSaveResult>({
        url: SAVE_URL,
        method: 'POST',
        data: request,
    });
};
