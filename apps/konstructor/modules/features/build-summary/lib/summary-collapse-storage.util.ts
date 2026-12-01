/**
 * Развёрнута ли сводка сборки на страницах документов. Это удобство одного
 * браузера: в слепок сделки не попадает. Хранилище недоступно (приватный
 * режим, запрет данных во фрейме) — сводка открывается свёрнутой.
 */
const SUMMARY_EXPANDED_STORAGE_KEY = 'konstructor:summary-expanded';

export const readSummaryExpanded = (): boolean => {
    try {
        return localStorage.getItem(SUMMARY_EXPANDED_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
};

export const storeSummaryExpanded = (expanded: boolean): void => {
    try {
        localStorage.setItem(SUMMARY_EXPANDED_STORAGE_KEY, expanded ? '1' : '0');
    } catch {
        // запоминание необязательно: выбор действует, пока открыта страница
    }
};
