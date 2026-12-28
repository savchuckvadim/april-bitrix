import {
    AIRTIME_COLUMN_TEXT,
    insertAfterCallings,
    type AirtimeColumnData,
} from '../../merged-kpi-calling-report/lib/airtime-column.util';
import { AIRTIME_COLUMN_CODE } from '@/modules/shared/lib/airtime-column.const';
import type { ExcelReportRow } from '../model/excel-report.types';

/**
 * Строки Excel с колонкой «Эфирное время, мин» — после звонков, как на
 * экране. Данные не готовы — колонки нет (пользователь видит уведомление):
 * нули в файле читались бы как «не звонил».
 */
export const withExcelAirtimeColumn = (
    rows: readonly ExcelReportRow[],
    data: AirtimeColumnData,
): ExcelReportRow[] =>
    data.status === 'ready'
        ? rows.map(row => ({
              ...row,
              kpi: insertAfterCallings(row.kpi, kpi => String(kpi.id), {
                  id: AIRTIME_COLUMN_CODE,
                  action: AIRTIME_COLUMN_TEXT.minutesName,
                  count: data.minutesByUser.get(Number(row.id)) ?? 0,
              }),
          }))
        : [...rows];
