import type { StatusTone } from '@workspace/april-ui/tones';
import type { DataImportStatus } from '../model/types';

/** Как показать состояние загрузки: подпись по-русски и цвет. */
export interface DataImportStatusView {
    label: string;
    tone: StatusTone;
}

const STATUS_VIEW: Readonly<Record<DataImportStatus, DataImportStatusView>> = {
    uploaded: { label: 'Файл загружен', tone: 'neutral' },
    duplicates_queued: { label: 'Проверка дублей ждёт очереди', tone: 'info' },
    duplicates_running: { label: 'Идёт проверка дублей', tone: 'info' },
    duplicates_done: { label: 'Дубли проверены', tone: 'primary' },
    duplicates_failed: { label: 'Проверка дублей не удалась', tone: 'destructive' },
    cancelled: { label: 'Проверка дублей остановлена', tone: 'warning' },
    write_queued: { label: 'Запись ждёт очереди', tone: 'info' },
    write_running: { label: 'Идёт запись', tone: 'info' },
    write_done: { label: 'Записано', tone: 'success' },
    write_failed: { label: 'Запись прервалась', tone: 'destructive' },
    write_cancelled: { label: 'Запись остановлена', tone: 'warning' },
    rollback_queued: { label: 'Откат ждёт очереди', tone: 'info' },
    rollback_running: { label: 'Идёт откат', tone: 'info' },
    rollback_done: { label: 'Откачено', tone: 'muted' },
    rollback_failed: { label: 'Откат не удался', tone: 'destructive' },
};

const UNKNOWN_VIEW: DataImportStatusView = { label: 'Состояние неизвестно', tone: 'muted' };

/** Подпись и цвет состояния; незнакомое значение — нейтральная подпись, не код. */
export const dataImportStatusView = (status: string): DataImportStatusView =>
    (STATUS_VIEW as Readonly<Record<string, DataImportStatusView>>)[status] ?? UNKNOWN_VIEW;

/** Все состояния — для разбора событий WS. */
export const DATA_IMPORT_STATUSES = Object.keys(STATUS_VIEW) as DataImportStatus[];

export const isDataImportStatus = (value: unknown): value is DataImportStatus =>
    typeof value === 'string' && (DATA_IMPORT_STATUSES as readonly string[]).includes(value);

const DUPLICATES_ACTIVE: readonly DataImportStatus[] = ['duplicates_queued', 'duplicates_running'];
const WRITE_ACTIVE: readonly DataImportStatus[] = ['write_queued', 'write_running'];
const ROLLBACK_ACTIVE: readonly DataImportStatus[] = ['rollback_queued', 'rollback_running'];

/** Проверка дублей ждёт очереди или идёт. */
export const isDuplicatesActive = (status: DataImportStatus): boolean =>
    DUPLICATES_ACTIVE.includes(status);

/** Запись ждёт очереди или идёт. */
export const isWriteActive = (status: DataImportStatus): boolean =>
    WRITE_ACTIVE.includes(status);

/** Откат ждёт очереди или идёт. */
export const isRollbackActive = (status: DataImportStatus): boolean =>
    ROLLBACK_ACTIVE.includes(status);

/** Что-то идёт на сервере: состояние надо обновлять. */
export const isDataImportBusy = (status: DataImportStatus): boolean =>
    isDuplicatesActive(status) || isWriteActive(status) || isRollbackActive(status);

/** Остановить можно проверку дублей и запись (откат не останавливается). */
export const canCancelDataImport = (status: DataImportStatus): boolean =>
    isDuplicatesActive(status) || isWriteActive(status);

const DUPLICATES_STARTABLE: readonly DataImportStatus[] = [
    'uploaded',
    'cancelled',
    'duplicates_failed',
    'rollback_done',
];

/** Запустить проверку дублей впервые (или после сбоя, остановки, отката). */
export const canStartDuplicates = (status: DataImportStatus): boolean =>
    DUPLICATES_STARTABLE.includes(status);

/** Проверить заново готовую проверку: только пока запись не начиналась. */
export const canRestartDuplicates = (status: DataImportStatus): boolean =>
    status === 'duplicates_done';

const WRITE_STARTED: readonly DataImportStatus[] = [
    'write_queued',
    'write_running',
    'write_done',
    'write_failed',
    'write_cancelled',
    'rollback_queued',
    'rollback_running',
    'rollback_failed',
];

/** Запись уже начиналась: повторная проверка дублей закрыта до отката. */
export const hasWriteStarted = (status: DataImportStatus): boolean =>
    WRITE_STARTED.includes(status);

/** Как запустить запись из этого состояния; null — сейчас нельзя. */
export type DataImportWriteStartKind = 'start' | 'resume' | 'again';

const WRITE_START_KIND: Partial<Record<DataImportStatus, DataImportWriteStartKind>> = {
    duplicates_done: 'start',
    write_failed: 'resume',
    write_cancelled: 'resume',
    rollback_done: 'again',
};

export const writeStartKind = (status: DataImportStatus): DataImportWriteStartKind | null =>
    WRITE_START_KIND[status] ?? null;

const ROLLBACKABLE: readonly DataImportStatus[] = [
    'write_done',
    'write_failed',
    'write_cancelled',
    'rollback_failed',
];

/** Откатить можно, когда запись была и сейчас не идёт. */
export const canRollbackDataImport = (status: DataImportStatus): boolean =>
    ROLLBACKABLE.includes(status);
