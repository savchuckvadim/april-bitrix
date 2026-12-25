import type { ConnectionError } from './connection.types';

/** Ответил не бэкенд, а прокси перед ним: сам бэкенд недоступен. */
const UNREACHABLE_STATUSES: ReadonlySet<number> = new Set([502, 503, 504]);

/**
 * Обычные исключения приложения (опечатка в коде, «ошибка бэкенда» из
 * customAxios) ответа тоже не имеют — отличаем их по признаку axios, иначе
 * они сошли бы за обрыв связи.
 */
const isRequestError = (error: unknown): error is ConnectionError =>
    typeof error === 'object' &&
    error !== null &&
    'isAxiosError' in error &&
    error.isAxiosError === true;

const isCancelled = (error: ConnectionError): boolean =>
    error.code === 'ERR_CANCELED' ||
    error.name === 'CanceledError' ||
    error.config?.signal?.aborted === true;

/**
 * Бэкенд недоступен: ответа нет вовсе (сеть, таймаут) либо за него ответил
 * прокси (502, 503, 504). Отменённый запрос — не сбой связи.
 */
export const isConnectionError = (error: unknown): error is ConnectionError => {
    if (!isRequestError(error) || isCancelled(error)) return false;
    return !error.response || UNREACHABLE_STATUSES.has(error.response.status);
};
