import { format, isValid, parseISO } from 'date-fns';
import {
    KPI_TASK_STORE_CONFIRM_TEXT,
    KPI_TASK_STORE_MODE_HINTS,
    KPI_TASK_STORE_MODE_LABELS,
    KPI_TASK_STORE_TEXT,
} from '../consts/kpi-task-store.const';
import {
    KPI_TASK_STORE_MODE,
    KPI_TASK_STORE_RELOAD_STATUS,
    KPI_TASK_SYNC_STATUS,
    type KpiTaskStoreMode,
    type KpiTaskStoreReloadResult,
    type KpiTaskStoreReloadScope,
    type KpiTaskStoreStatus,
    type KpiTaskStoreSync,
} from '../model';

/**
 * Вид карточки «Задачи в нашей базе»: режим, числа базы, отметки проходов
 * и ответ перечитки — словами, без кодов. Даты — коротко «23.12 09:45»
 * по часам браузера, как в карточке хранилища дней.
 */

const T = KPI_TASK_STORE_TEXT;
const CYRILLIC = /[а-яё]/i;

export type KpiTaskStoreTone = 'muted' | 'success' | 'warning' | 'destructive';

/** Строка списка «подпись — значение». */
export interface KpiTaskStoreFactView {
    key: string;
    label: string;
    value: string;
    tone?: KpiTaskStoreTone;
    /** Короткое значение-состояние — бейджем (режим, итог прохода). */
    badge?: boolean;
    /** Подсказка по наведению. */
    title?: string;
}

/** Режим из ответа; неизвестное значение — «выключено», как у бэка. */
export const resolveKpiTaskStoreMode = (value: unknown): KpiTaskStoreMode =>
    Object.values(KPI_TASK_STORE_MODE).find(mode => mode === value) ??
    KPI_TASK_STORE_MODE.off;

/** Отметка прохода «23.12 09:45»; не было или дата битая — «ещё не было». */
export const markText = (iso: string | null | undefined): string => {
    if (!iso) return T.never;
    const parsed = parseISO(iso);
    return isValid(parsed) ? format(parsed, 'dd.MM HH:mm') : T.never;
};

/** Число с разрядами: 44438 → «44 438». */
export const countText = (value: number): string =>
    Number.isFinite(value) ? value.toLocaleString('ru-RU') : '—';

/** Последний проход словами и тоном. */
export const syncStatusView = (
    sync: KpiTaskStoreSync,
): { text: string; tone: KpiTaskStoreTone } => {
    if (sync.status === KPI_TASK_SYNC_STATUS.ok) {
        return { text: T.statusOk, tone: 'success' };
    }
    if (sync.status === KPI_TASK_SYNC_STATUS.error) {
        return { text: T.statusError, tone: 'destructive' };
    }
    return { text: T.statusLoading(markText(sync.updatedAt)), tone: 'warning' };
};

/**
 * Текст ошибки прохода для экрана: по-русски — как есть, иначе (текст
 * Битрикса или базы) — общая фраза, а сам текст — в подсказке. Нет ошибки — null.
 */
export const syncErrorView = (
    error: string | null,
): { text: string; title?: string } | null => {
    const trimmed = error?.trim();
    if (!trimmed) return null;
    return CYRILLIC.test(trimmed)
        ? { text: trimmed }
        : { text: T.errorFallback, title: trimmed };
};

const syncFacts = (sync: KpiTaskStoreSync): KpiTaskStoreFactView[] => {
    const F = T.facts;
    const status = syncStatusView(sync);
    const facts: KpiTaskStoreFactView[] = [
        {
            key: 'group',
            label: F.group,
            value:
                sync.groupId === null ? T.groupNone : T.groupValue(sync.groupId),
        },
        { key: 'delta', label: F.delta, value: markText(sync.deltaAt) },
        { key: 'cursor', label: F.cursor, value: markText(sync.cursorChangedAt) },
        {
            key: 'openReload',
            label: F.openReload,
            value: markText(sync.openReloadedAt),
        },
        {
            key: 'fullReload',
            label: F.fullReload,
            value: markText(sync.fullLoadedAt),
        },
        {
            key: 'status',
            label: F.status,
            value: status.text,
            tone: status.tone,
            badge: true,
        },
    ];
    const error = syncErrorView(sync.error);
    if (error) {
        facts.push({
            key: 'error',
            label: F.error,
            value: error.text,
            tone: 'destructive',
            title: error.title,
        });
    }
    return facts;
};

/**
 * Список фактов карточки: режим и интервал, числа базы на момент ответа и
 * (если загрузка была) группа, отметки проходов, итог и ошибка.
 */
export const kpiTaskStoreFacts = (
    status: KpiTaskStoreStatus,
): KpiTaskStoreFactView[] => {
    const F = T.facts;
    const mode = resolveKpiTaskStoreMode(status.mode);
    const facts: KpiTaskStoreFactView[] = [
        {
            key: 'mode',
            label: F.mode,
            value: KPI_TASK_STORE_MODE_LABELS[mode],
            tone: mode === KPI_TASK_STORE_MODE.on ? 'success' : 'muted',
            badge: true,
            title: KPI_TASK_STORE_MODE_HINTS[mode],
        },
        {
            key: 'interval',
            label: F.interval,
            value: T.intervalValue(status.refreshIntervalMin),
        },
        { key: 'rows', label: F.rows, value: countText(status.rows) },
        { key: 'open', label: F.open, value: countText(status.open) },
        {
            key: 'overdueNow',
            label: F.overdueNow,
            value: T.overdueValue(
                countText(status.overdueNow),
                markText(status.checkedAt),
            ),
        },
    ];
    return status.sync ? [...facts, ...syncFacts(status.sync)] : facts;
};

/** Ответ перечитки для человека: «поставлено» или «уже идёт» и пояснение сервера. */
export const reloadResultView = (
    result: KpiTaskStoreReloadResult,
): { text: string; tone: 'ok' | 'warning' } => {
    const alreadyRunning =
        result.status === KPI_TASK_STORE_RELOAD_STATUS.alreadyRunning;
    const head = alreadyRunning ? T.alreadyRunning : T.queued;
    const message = result.message?.trim();
    return {
        text: message && CYRILLIC.test(message) ? `${head}. ${message}` : head,
        tone: alreadyRunning ? 'warning' : 'ok',
    };
};

/** Тексты подтверждения перечитки. */
export const reloadConfirmView = (scope: KpiTaskStoreReloadScope) =>
    KPI_TASK_STORE_CONFIRM_TEXT[scope];
