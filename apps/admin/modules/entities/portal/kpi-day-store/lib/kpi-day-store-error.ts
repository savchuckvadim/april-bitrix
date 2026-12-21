import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { KPI_DAY_STORE_ERROR_TEXT } from '../consts/kpi-day-store.const';

/**
 * Ошибка ручек хранилища словами по-русски: по коду ответа, а текст
 * сервера — только если он по-русски (общий разбор `russianApiErrorText`).
 */
export const kpiDayStoreErrorText = (error: unknown): string =>
    russianApiErrorText(error, KPI_DAY_STORE_ERROR_TEXT);
