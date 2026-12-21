import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { KPI_SHEET_ERROR_TEXT } from '../consts/kpi-sheet.const';

/**
 * Ошибка ручек записи в Google-таблицу словами по-русски: текст сервера —
 * если он по-русски («Портал не найден…», «Период шире 62 дней…»), иначе
 * по коду ответа. 404 без русского текста — у сервера нет этих ручек.
 */
export const kpiSheetErrorText = (error: unknown): string =>
    russianApiErrorText(error, KPI_SHEET_ERROR_TEXT);
