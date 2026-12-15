import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { KPI_DAY_STORE_ERROR_TEXT } from '../consts/kpi-day-store.const';

/**
 * Ошибка ручек хранилища словами по-русски: по коду ответа, а текст
 * сервера — только если он по-русски (сообщения DTO и сервисов бэка), не
 * «Request failed with status code 403» и не «Forbidden resource».
 */

const CYRILLIC = /[а-яё]/i;

const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const response = (error as { response?: { status?: unknown } }).response;
    return typeof response?.status === 'number' ? response.status : null;
};

const hasResponse = (error: unknown): boolean =>
    !!error &&
    typeof error === 'object' &&
    (error as { response?: unknown }).response !== undefined;

export const kpiDayStoreErrorText = (error: unknown): string => {
    const T = KPI_DAY_STORE_ERROR_TEXT;
    const server = getApiErrorMessage(error, '');
    const russian = CYRILLIC.test(server) ? server : null;
    const status = statusOf(error);
    if (status === 401) return T.unauthorized;
    if (status === 403) return T.forbidden;
    if (russian) return russian;
    if (status === 404) return T.notFound;
    if (status === 400) return T.badRequest;
    if (status !== null) return T.other(status);
    return hasResponse(error) ? T.unknown : T.network;
};
