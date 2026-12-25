import type { ConnectionError } from './connection.types';

/** Ответил не бэкенд, а прокси перед ним: сам бэкенд недоступен. */
const UNREACHABLE_STATUSES: ReadonlySet<number> = new Set([502, 503, 504]);

/** Прокси не дождался ответа бэкенда. */
const GATEWAY_TIMEOUT_STATUS = 504;

/**
 * Коды таймаута axios: обычно `ECONNABORTED`, а с `clarifyTimeoutError` и у
 * адаптера fetch — `ETIMEDOUT`. Одинаково во всех трёх наших версиях.
 */
const TIMEOUT_CODES: ReadonlySet<string> = new Set([
    'ECONNABORTED',
    'ETIMEDOUT',
]);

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

/**
 * Запрос дошёл, но ответа не дождались: наш таймаут или 504 от прокси. Бэкенд,
 * скорее всего, перегружен, и повтор добавил бы ему работы.
 */
export const isTimeoutError = ({ code, response }: ConnectionError): boolean =>
    response
        ? response.status === GATEWAY_TIMEOUT_STATUS
        : TIMEOUT_CODES.has(code ?? '');
