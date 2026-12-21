import { describe, expect, it } from 'vitest';
import { KPI_SHEET_ERROR_TEXT } from '../../consts/kpi-sheet.const';
import { kpiSheetErrorText } from '../kpi-sheet-error';

/*
 * Ошибки ручек записи в таблицу — по-русски: текст сервера, если он
 * по-русски, иначе по коду ответа; без «Request failed…» и «Forbidden».
 */

const axiosError = (status: number, message: string) => ({
    message: `Request failed with status code ${status}`,
    response: { status, data: { message } },
});

describe('ошибки ручек Google-таблицы', () => {
    it('нет прав и истёкшая сессия — свои тексты', () => {
        expect(kpiSheetErrorText(axiosError(403, 'Forbidden resource'))).toBe(
            KPI_SHEET_ERROR_TEXT.forbidden,
        );
        expect(kpiSheetErrorText(axiosError(401, 'Unauthorized'))).toBe(
            KPI_SHEET_ERROR_TEXT.unauthorized,
        );
    });

    it('русский текст сервера — как есть (портал не найден, период шире)', () => {
        expect(
            kpiSheetErrorText(
                axiosError(404, 'Портал не найден по домену x.bitrix24.ru'),
            ),
        ).toBe('Портал не найден по домену x.bitrix24.ru');
        expect(
            kpiSheetErrorText(
                axiosError(400, 'Период шире 62 дней — сузьте диапазон.'),
            ),
        ).toBe('Период шире 62 дней — сузьте диапазон.');
    });

    it('404 без русского текста — у сервера нет этих ручек', () => {
        expect(
            kpiSheetErrorText(
                axiosError(404, 'Cannot GET /api/admin/kpi-sheet/list'),
            ),
        ).toBe(KPI_SHEET_ERROR_TEXT.notFound);
    });

    it('400 и прочее — по коду; без ответа — сервер не отвечает', () => {
        expect(kpiSheetErrorText(axiosError(400, 'Bad Request'))).toBe(
            KPI_SHEET_ERROR_TEXT.badRequest,
        );
        expect(kpiSheetErrorText(axiosError(502, 'Bad Gateway'))).toBe(
            KPI_SHEET_ERROR_TEXT.other(502),
        );
        expect(kpiSheetErrorText(new Error('Network Error'))).toBe(
            KPI_SHEET_ERROR_TEXT.network,
        );
    });
});
