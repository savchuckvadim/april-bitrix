import type { AppDispatch } from '@/modules/app/model/store';
import type { DigestReport } from '../index';
import { digestActions } from '../digest-slice';
import { pollDigestNow, receiveDigestPartial } from '../digest-thunks';

/** WS-события дайджеста (зеркало KPI_DIGEST_WS_EVENTS бэка). */
export const DIGEST_WS_EVENTS = {
    DONE: 'kpi-report:digest:done',
    /** Промежуточный ответ (только запросам с progressive). */
    PARTIAL: 'kpi-report:digest:partial',
    ERROR: 'kpi-report:digest:error',
} as const;

/** Тело done/partial: тот же отчёт, что в конверте POST. */
export interface DigestWsReportPayload {
    requestKey: string;
    data?: DigestReport;
}

export interface DigestWsErrorPayload {
    requestKey: string;
    message?: string;
}

/**
 * Итог: с данными — применяем сразу, без лишнего POST; без данных —
 * немедленный повторный POST. Матчинг по requestKey — в редьюсерах.
 */
export const handleDigestDone = (
    dispatch: AppDispatch,
    payload: DigestWsReportPayload | undefined,
): void => {
    if (!payload?.requestKey) return;
    if (payload.data) {
        dispatch(digestActions.arrived({ requestKey: payload.requestKey, data: payload.data }));
        return;
    }
    dispatch(pollDigestNow());
};

/**
 * Промежуточный ответ: показать готовое и ждать дальше (итог придёт done
 * или опросом — он на partial не гаснет и ставится заново, если погас).
 * Без данных — нечего показывать.
 */
export const handleDigestPartial = (
    dispatch: AppDispatch,
    payload: DigestWsReportPayload | undefined,
): void => {
    if (!payload?.requestKey || !payload.data) return;
    dispatch(receiveDigestPartial(payload.requestKey, payload.data));
};

export const handleDigestError = (
    dispatch: AppDispatch,
    payload: DigestWsErrorPayload | undefined,
): void => {
    if (!payload?.requestKey) return;
    dispatch(
        digestActions.failed({
            requestKey: payload.requestKey,
            message: payload.message ?? 'Расчёт дайджеста упал',
        }),
    );
};
