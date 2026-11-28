import type { SupplyReportFormat } from '../model/types';
import { parseSupplyReportFormat } from './supply-report-format.util';

/**
 * Последний формат отчёта о поставке, выбранный менеджером, помнится в браузере
 * между сессиями. Это удобство одного браузера: в слепок сделки и в настройки
 * портала формат не попадает. Хранилище бывает недоступно (приватный режим,
 * запрет данных во фрейме) — тогда выбор живёт до закрытия вкладки.
 */
export const SUPPLY_REPORT_FORMAT_STORAGE_KEY = 'konstructor:supply-report-format';

/** null — менеджер формат ещё не выбирал, запись чужая или хранилище недоступно. */
export const readStoredSupplyReportFormat = (): SupplyReportFormat | null => {
    try {
        return parseSupplyReportFormat(localStorage.getItem(SUPPLY_REPORT_FORMAT_STORAGE_KEY));
    } catch {
        return null;
    }
};

export const storeSupplyReportFormat = (format: SupplyReportFormat): void => {
    try {
        localStorage.setItem(SUPPLY_REPORT_FORMAT_STORAGE_KEY, format);
    } catch {
        // запоминание необязательно: выбор действует, пока открыта вкладка
    }
};
