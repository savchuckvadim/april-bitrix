import { describe, expect, it } from 'vitest';
import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_ERROR_TEXT,
} from '../../consts/kpi-sheet.const';
import {
    isRequestTimeout,
    kpiSheetCheckErrorText,
    kpiSheetErrorText,
} from '../kpi-sheet-error';

/*
 * Ошибки ручек записи в таблицу — по-русски: текст сервера, если он
 * по-русски (у отказа 400 — из `errors` конверта), иначе по коду ответа;
 * без «Request failed…» и «Forbidden». Долгая проверка доступа — это
 * Google или прокси, а не «сервер админки не отвечает».
 */

// Конверт ошибки бэка (GlobalExceptionFilter): { resultCode: 1, message }.
const httpError = (status: number, message: string) => ({
    message: `Request failed with status code ${status}`,
    response: { status, data: { resultCode: 1, message } },
});

// Отказ 400: { resultCode: 1, message: 'Validation failed', errors: [...] }.
const validationError = (...errors: string[]) => ({
    message: 'Request failed with status code 400',
    response: {
        status: 400,
        data: { resultCode: 1, message: 'Validation failed', errors },
    },
});

// Браузер не дождался ответа: axios без response, с кодом таймаута.
const timeoutError = (code: string) => ({
    message: 'timeout of 300000ms exceeded',
    code,
});

describe('ошибки ручек Google-таблицы', () => {
    it('нет прав и истёкшая сессия — свои тексты', () => {
        expect(kpiSheetErrorText(httpError(403, 'Forbidden resource'))).toBe(
            KPI_SHEET_ERROR_TEXT.forbidden,
        );
        expect(kpiSheetErrorText(httpError(401, 'Unauthorized'))).toBe(
            KPI_SHEET_ERROR_TEXT.unauthorized,
        );
    });

    it('русский текст сервера — как есть (портал не найден)', () => {
        expect(
            kpiSheetErrorText(
                httpError(404, 'Портал не найден по домену x.bitrix24.ru'),
            ),
        ).toBe('Портал не найден по домену x.bitrix24.ru');
    });

    it('отказ 400 — русская причина из errors, а не «Validation failed»', () => {
        expect(
            kpiSheetErrorText(
                validationError('Период шире 62 дней — сузьте диапазон.'),
            ),
        ).toBe('Период шире 62 дней — сузьте диапазон.');
        expect(
            kpiSheetErrorText(
                validationError(
                    'from must match pattern',
                    'Период «2019-12-01 — 2019-12-05» вне лет 2020–2100.',
                ),
            ),
        ).toBe('Период «2019-12-01 — 2019-12-05» вне лет 2020–2100.');
    });

    it('отказ 400 без русской причины — общий текст про даты', () => {
        expect(
            kpiSheetErrorText(validationError('from must be a string')),
        ).toBe(KPI_SHEET_ERROR_TEXT.badRequest);
    });

    it('404 без русского текста — у сервера нет этих ручек', () => {
        expect(
            kpiSheetErrorText(
                httpError(404, 'Cannot GET /api/admin/kpi-sheet/list'),
            ),
        ).toBe(KPI_SHEET_ERROR_TEXT.notFound);
    });

    it('прочее — по коду; без ответа — сервер не отвечает', () => {
        expect(kpiSheetErrorText(httpError(502, 'Bad Gateway'))).toBe(
            KPI_SHEET_ERROR_TEXT.other(502),
        );
        expect(kpiSheetErrorText(new Error('Network Error'))).toBe(
            KPI_SHEET_ERROR_TEXT.network,
        );
    });
});

describe('«Проверить доступ» не дождалась ответа', () => {
    it('таймаут браузера и 504 шлюза — это Google или прокси', () => {
        for (const error of [
            timeoutError('ECONNABORTED'),
            timeoutError('ETIMEDOUT'),
            httpError(504, 'Gateway Timeout'),
        ]) {
            expect(isRequestTimeout(error)).toBe(true);
            expect(kpiSheetCheckErrorText(error)).toBe(
                KPI_SHEET_ACTIONS_TEXT.checkTimeout,
            );
        }
    });

    it('обрыв сети и прочие ошибки — общие тексты', () => {
        expect(isRequestTimeout(new Error('Network Error'))).toBe(false);
        expect(kpiSheetCheckErrorText(new Error('Network Error'))).toBe(
            KPI_SHEET_ERROR_TEXT.network,
        );
        expect(kpiSheetCheckErrorText(httpError(403, 'Forbidden'))).toBe(
            KPI_SHEET_ERROR_TEXT.forbidden,
        );
    });
});
