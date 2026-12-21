import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_ERROR_TEXT,
} from '../consts/kpi-sheet.const';

/**
 * Ошибка ручек записи в Google-таблицу словами по-русски: текст сервера —
 * если он по-русски (причина отказа 400 из `errors`, «Портал не найден…»),
 * иначе по коду ответа. 404 без русского текста — у сервера нет этих ручек.
 */
export const kpiSheetErrorText = (error: unknown): string =>
    russianApiErrorText(error, KPI_SHEET_ERROR_TEXT);

/** Коды axios, когда браузер не дождался ответа. */
const TIMEOUT_CODES: readonly string[] = ['ECONNABORTED', 'ETIMEDOUT'];

/** Ответ шлюза перед сервером админки: не дождался сервера. */
const GATEWAY_TIMEOUT = 504;

/**
 * Не дождались ответа: таймаут запроса в браузере (axios) или 504 шлюза.
 * Сервер в это время ещё ходит в Google — это не «сервер не отвечает».
 */
export const isRequestTimeout = (error: unknown): boolean => {
    if (!error || typeof error !== 'object') return false;
    const { code, response } = error as {
        code?: unknown;
        response?: { status?: unknown };
    };
    if (typeof code === 'string' && TIMEOUT_CODES.includes(code)) return true;
    return response?.status === GATEWAY_TIMEOUT;
};

/**
 * Ошибка «Проверить доступ»: проверка синхронно ходит в Google с повторами,
 * поэтому долгий ответ — это Google или исходящий прокси, а не сервер
 * админки.
 */
export const kpiSheetCheckErrorText = (error: unknown): string =>
    isRequestTimeout(error)
        ? KPI_SHEET_ACTIONS_TEXT.checkTimeout
        : kpiSheetErrorText(error);
