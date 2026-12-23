import {
    portalShortDateTime,
    portalTimeZone,
    type PortalTimeZone,
} from '@/modules/shared/lib/portal-time';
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
 * и ответ перечитки — словами, без кодов. Даты — коротко «23.12 09:45»,
 * как в карточке хранилища дней, но по поясу портала: бэк отдаёт моменты
 * в UTC, а у gsirk и alfacentr часы не московские.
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

/**
 * Отметка прохода «23.12 09:45» по часам портала; не было или дата битая —
 * «ещё не было».
 */
export const markText = (
    iso: string | null | undefined,
    timeZone: PortalTimeZone,
): string => portalShortDateTime(iso, timeZone) ?? T.never;

/** Число с разрядами: 44438 → «44 438». */
export const countText = (value: number): string =>
    Number.isFinite(value) ? value.toLocaleString('ru-RU') : '—';

/** Последний проход словами и тоном. */
export const syncStatusView = (
    sync: KpiTaskStoreSync,
    timeZone: PortalTimeZone,
): { text: string; tone: KpiTaskStoreTone } => {
    if (sync.status === KPI_TASK_SYNC_STATUS.ok) {
        return { text: T.statusOk, tone: 'success' };
    }
    if (sync.status === KPI_TASK_SYNC_STATUS.error) {
        return { text: T.statusError, tone: 'destructive' };
    }
    return {
        text: T.statusLoading(markText(sync.updatedAt, timeZone)),
        tone: 'warning',
    };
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

/**
 * Строка ошибки. Бэк стирает ошибку только удачным проходом: пока новый
 * идёт, в строке ещё ошибка прошлого — она приглушена и подписана так, а
 * красная «Ошибка» — только у прохода, который сам не удался.
 */
const syncErrorFact = (
    sync: KpiTaskStoreSync,
    error: { text: string; title?: string },
): KpiTaskStoreFactView => {
    const isOwn = sync.status === KPI_TASK_SYNC_STATUS.error;
    return {
        key: 'error',
        label: isOwn ? T.facts.error : T.facts.previousError,
        value: error.text,
        tone: isOwn ? 'destructive' : 'muted',
        title: error.title,
    };
};

/**
 * «Изменения дочитаны до»: полная загрузка была, а курсора нет — дочитка
 * упёрлась в предел страниц (признак бэка «курсор отстал»), а не «ещё не было».
 */
const cursorFact = (
    sync: KpiTaskStoreSync,
    mark: (iso: string | null) => string,
): KpiTaskStoreFactView =>
    sync.fullLoadedAt && !sync.cursorChangedAt
        ? {
              key: 'cursor',
              label: T.facts.cursor,
              value: T.cursorLost,
              tone: 'warning',
              title: T.cursorLostHint,
          }
        : { key: 'cursor', label: T.facts.cursor, value: mark(sync.cursorChangedAt) };

const syncFacts = (
    sync: KpiTaskStoreSync,
    timeZone: PortalTimeZone,
): KpiTaskStoreFactView[] => {
    const F = T.facts;
    const status = syncStatusView(sync, timeZone);
    const mark = (iso: string | null) => markText(iso, timeZone);
    const facts: KpiTaskStoreFactView[] = [
        {
            key: 'group',
            label: F.group,
            value:
                sync.groupId === null ? T.groupNone : T.groupValue(sync.groupId),
        },
        { key: 'delta', label: F.delta, value: mark(sync.deltaAt) },
        cursorFact(sync, mark),
        {
            key: 'openReload',
            label: F.openReload,
            value: mark(sync.openReloadedAt),
            title: T.openReloadHint,
        },
        {
            key: 'fullReload',
            label: F.fullReload,
            value: mark(sync.fullLoadedAt),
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
    if (error) facts.push(syncErrorFact(sync, error));
    return facts;
};

/**
 * Список фактов карточки: режим и интервал, числа базы на момент ответа и
 * (если загрузка была) группа, отметки проходов, итог и ошибка. Время —
 * по поясу портала из ответа (`status.domain`).
 */
export const kpiTaskStoreFacts = (
    status: KpiTaskStoreStatus,
): KpiTaskStoreFactView[] => {
    const F = T.facts;
    const timeZone = portalTimeZone(status.domain);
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
                markText(status.checkedAt, timeZone),
            ),
        },
    ];
    return status.sync
        ? [...facts, ...syncFacts(status.sync, timeZone)]
        : facts;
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
