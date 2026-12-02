/**
 * Ручка страницы звонка на бэке kpi-report-sales. Зовёт её только сервер
 * Next (адрес бэкенда в браузер не попадает).
 */

/** Страница звонка по ссылке-пропуску. */
export const CALL_PAGE_API_PATH = '/api/ai-analytics/call-page';

/** Параметр запроса с личным ключом руководителя. */
export const CALL_PAGE_LEAD_QUERY = 'lead';

/**
 * Путь запроса страницы звонка. Открыли по личной ссылке руководителя
 * (`/call/<ключ>/lead/<личный ключ>`) — личный ключ уходит параметром
 * `?lead=`: при настройке портала «рекомендации только руководителям» сервер
 * по нему отдаёт рекомендации. Адрес, который видит пользователь, не меняется.
 */
export function callPageApiPath(token: string, lead?: string | null): string {
    const path = `${CALL_PAGE_API_PATH}/${encodeURIComponent(token)}`;
    if (!lead) return path;
    const query = new URLSearchParams({ [CALL_PAGE_LEAD_QUERY]: lead });
    return `${path}?${query.toString()}`;
}
