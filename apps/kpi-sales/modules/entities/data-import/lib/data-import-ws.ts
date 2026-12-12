import type {
    DataImportDuplicatesProgress,
    DataImportDuplicatesSummary,
    DataImportRollbackSummary,
    DataImportStatus,
    DataImportWriteProgress,
    DataImportWriteSummary,
} from '../model/types';
import { isDataImportStatus } from './data-import-status';

/** WS-события загрузки (зеркало бэка DATA_IMPORT_WS_EVENTS). */
export const DATA_IMPORT_WS_EVENTS = {
    DUPLICATES_PROGRESS: 'data-import:duplicates:progress',
    DUPLICATES_DONE: 'data-import:duplicates:done',
    DUPLICATES_ERROR: 'data-import:duplicates:error',
    DUPLICATES_CANCELLED: 'data-import:duplicates:cancelled',
    WRITE_PROGRESS: 'data-import:write:progress',
    WRITE_DONE: 'data-import:write:done',
    WRITE_ERROR: 'data-import:write:error',
    WRITE_CANCELLED: 'data-import:write:cancelled',
    ROLLBACK_PROGRESS: 'data-import:rollback:progress',
    ROLLBACK_DONE: 'data-import:rollback:done',
    ROLLBACK_ERROR: 'data-import:rollback:error',
} as const;

export type DataImportWsEventName =
    (typeof DATA_IMPORT_WS_EVENTS)[keyof typeof DATA_IMPORT_WS_EVENTS];

export const DATA_IMPORT_WS_EVENT_NAMES = Object.values(
    DATA_IMPORT_WS_EVENTS,
) as DataImportWsEventName[];

/** Комната портала: события всех загрузок портала (зеркало бэка dataImportRoom). */
export const dataImportRoom = (domain: string): string => `data-import:${domain.toLowerCase()}`;

interface WsEventBase {
    importId: string;
    status: DataImportStatus;
}

/** Событие загрузки после разбора: что случилось и с какими данными. */
export type DataImportWsEvent =
    | (WsEventBase & { kind: 'duplicates-progress'; progress: DataImportDuplicatesProgress })
    | (WsEventBase & { kind: 'duplicates-done'; summary: DataImportDuplicatesSummary | null })
    | (WsEventBase & { kind: 'write-progress'; progress: DataImportWriteProgress })
    | (WsEventBase & { kind: 'write-finished'; summary: DataImportWriteSummary | null })
    | (WsEventBase & { kind: 'rollback-done'; summary: DataImportRollbackSummary | null })
    | (WsEventBase & { kind: 'failed'; message: string | null })
    | (WsEventBase & { kind: 'cancelled' });

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const isNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

/** Ход проверки дублей: проценты и штуки — числа. */
const isDuplicatesProgress = (value: unknown): value is DataImportDuplicatesProgress =>
    isRecord(value) && isNumber(value.percent) && isNumber(value.done) && isNumber(value.total);

/** Ход записи или отката: проценты, штуки и счётчики — числа. */
const isWriteProgress = (value: unknown): value is DataImportWriteProgress =>
    isRecord(value) &&
    isNumber(value.percent) &&
    isNumber(value.done) &&
    isNumber(value.total) &&
    isNumber(value.created) &&
    isNumber(value.merged) &&
    isNumber(value.skipped) &&
    isNumber(value.failed);

const summaryOf = <T>(value: unknown): T | null => (isRecord(value) ? (value as T) : null);

const messageOf = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value : null;

/**
 * Разбор события WS. Чужое, кривое или неполное событие — null: страница его
 * пропускает, а правильное состояние приходит опросом.
 */
export const parseDataImportWsEvent = (
    event: string,
    payload: unknown,
): DataImportWsEvent | null => {
    if (!isRecord(payload) || typeof payload.importId !== 'string' || !payload.importId) {
        return null;
    }
    if (!isDataImportStatus(payload.status)) return null;
    const base: WsEventBase = { importId: payload.importId, status: payload.status };
    const E = DATA_IMPORT_WS_EVENTS;
    switch (event) {
        case E.DUPLICATES_PROGRESS:
            return isDuplicatesProgress(payload.progress)
                ? { ...base, kind: 'duplicates-progress', progress: payload.progress }
                : null;
        case E.DUPLICATES_DONE:
            return {
                ...base,
                kind: 'duplicates-done',
                summary: summaryOf<DataImportDuplicatesSummary>(payload.summary),
            };
        case E.WRITE_PROGRESS:
        case E.ROLLBACK_PROGRESS:
            return isWriteProgress(payload.progress)
                ? { ...base, kind: 'write-progress', progress: payload.progress }
                : null;
        case E.WRITE_DONE:
            return {
                ...base,
                kind: 'write-finished',
                summary: summaryOf<DataImportWriteSummary>(payload.summary),
            };
        case E.WRITE_CANCELLED:
            return isRecord(payload.summary)
                ? {
                      ...base,
                      kind: 'write-finished',
                      summary: summaryOf<DataImportWriteSummary>(payload.summary),
                  }
                : { ...base, kind: 'cancelled' };
        case E.ROLLBACK_DONE:
            return {
                ...base,
                kind: 'rollback-done',
                summary: summaryOf<DataImportRollbackSummary>(payload.summary),
            };
        case E.DUPLICATES_ERROR:
        case E.WRITE_ERROR:
        case E.ROLLBACK_ERROR:
            return { ...base, kind: 'failed', message: messageOf(payload.message) };
        case E.DUPLICATES_CANCELLED:
            return { ...base, kind: 'cancelled' };
        default:
            return null;
    }
};

/** Событие завершает шаг: после него состояние стоит перечитать целиком. */
export const isFinalDataImportWsEvent = (event: DataImportWsEvent): boolean =>
    event.kind !== 'duplicates-progress' && event.kind !== 'write-progress';
