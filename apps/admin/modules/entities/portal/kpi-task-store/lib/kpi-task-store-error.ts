import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { KPI_TASK_STORE_ERROR_TEXT } from '../consts/kpi-task-store.const';

/**
 * Ошибка ручек хранилища задач словами по-русски: по коду ответа, а текст
 * сервера — только если он по-русски (в т. ч. «таблицы хранилища задач в
 * базе ещё не созданы» на 503).
 */
export const kpiTaskStoreErrorText = (error: unknown): string =>
    russianApiErrorText(error, KPI_TASK_STORE_ERROR_TEXT);
