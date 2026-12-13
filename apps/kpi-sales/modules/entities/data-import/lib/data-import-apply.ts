import type { DataImportListItem, DataImportState } from '../model/types';
import type { DataImportWsEvent } from './data-import-ws';

/**
 * Событие WS → новое состояние открытой загрузки. Меняется только то, что
 * несёт событие (состояние, ход, итог); чужая загрузка — состояние как было.
 * Список совпадений событие не несёт — его перечитывают после завершения шага.
 */
export const applyWsEventToState = (
    state: DataImportState,
    event: DataImportWsEvent,
): DataImportState => {
    if (state.session.importId !== event.importId) return state;
    const session = { ...state.session, status: event.status };
    switch (event.kind) {
        case 'duplicates-progress':
            return { ...state, session, progress: event.progress };
        case 'duplicates-done':
            return {
                ...state,
                session: { ...session, duplicates: event.summary ?? session.duplicates, error: null },
            };
        case 'write-progress':
            return { ...state, session, write: { ...state.write, progress: event.progress } };
        case 'write-finished':
            return {
                ...state,
                session,
                write: { ...state.write, summary: event.summary ?? state.write.summary },
            };
        case 'rollback-done':
            return {
                ...state,
                session,
                write: { ...state.write, rollback: event.summary ?? state.write.rollback },
            };
        case 'failed':
            return { ...state, session: { ...session, error: event.message ?? session.error } };
        case 'cancelled':
            return { ...state, session };
    }
};

/**
 * Событие WS → строка списка загрузок портала: состояние, процент и счётчики
 * записи или отката. Итоговые числа после завершения приходят перечитыванием
 * списка.
 */
export const applyWsEventToListItem = (
    item: DataImportListItem,
    event: DataImportWsEvent,
): DataImportListItem => {
    if (item.importId !== event.importId) return item;
    const next = { ...item, status: event.status };
    // Процент в списке — только записи и отката (как у бэка): ход проверки
    // дублей виден на открытой загрузке.
    if (event.kind === 'write-progress') {
        const { percent, created, merged, skipped, failed, phase } = event.progress;
        return phase === 'write'
            ? { ...next, percent, created, merged, skipped, failed }
            : { ...next, percent };
    }
    if (event.kind === 'failed') return { ...next, error: event.message ?? item.error };
    return next;
};

/** Применить событие к списку; загрузки нет в списке — null (список перечитать). */
export const applyWsEventToList = (
    items: readonly DataImportListItem[],
    event: DataImportWsEvent,
): DataImportListItem[] | null => {
    if (!items.some(item => item.importId === event.importId)) return null;
    return items.map(item => applyWsEventToListItem(item, event));
};
