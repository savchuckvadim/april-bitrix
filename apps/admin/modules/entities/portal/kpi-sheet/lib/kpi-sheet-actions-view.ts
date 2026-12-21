import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_WATCH,
} from '../consts/kpi-sheet.const';
import {
    KPI_SHEET_WRITE_STATUS,
    type KpiSheetCheckResult,
    type KpiSheetDay,
    type KpiSheetDayRange,
    type KpiSheetWriteResult,
    type KpiSheetWriteStatus,
} from '../model';
import { secondsLabel } from './kpi-sheet-format';
import { nightWindowWithSlack } from './kpi-sheet-period';

/**
 * Итоги «Проверить доступ» и «Записать сейчас» словами (без кодов) и
 * наблюдение за поставленной записью: какие дни ждём и когда хватит.
 */

const T = KPI_SHEET_ACTIONS_TEXT;

/** Итог действия под кнопками. */
export interface KpiSheetOutcome {
    text: string;
    tone: 'ok' | 'warning' | 'error';
    /** Подробности (файл, лист, сколько заняло) — приглушённо. */
    details: string[];
    /** Предупреждения сервера по настройкам портала. */
    notes: string[];
}

/** Запрос не прошёл (нет прав, сервер не ответил) — итог текстом ошибки. */
export const failedOutcome = (text: string): KpiSheetOutcome => ({
    text,
    tone: 'error',
    details: [],
    notes: [],
});

const tabLine = (result: KpiSheetCheckResult): string | null => {
    if (result.tabCreated) return T.tabCreated(result.tabName);
    if (result.tabAdopted) return T.tabAdopted(result.tabName);
    if (result.tabExisted) return T.tabExisted(result.tabName);
    return null;
};

/** «Проверить доступ»: текст сервера, что успело пройти, предупреждения. */
export const checkOutcome = (result: KpiSheetCheckResult): KpiSheetOutcome => ({
    text: result.message,
    tone: result.ok ? 'ok' : 'error',
    details: [
        result.fileTitle ? T.fileLine(result.fileTitle) : null,
        tabLine(result),
        result.probeWritten ? T.probeWritten : null,
        T.timingLine(secondsLabel(result.ms), result.requests, result.viaProxy),
    ].filter((line): line is string => line !== null),
    notes: result.notes,
});

const WRITE_FALLBACK: Readonly<Record<KpiSheetWriteStatus, string>> = {
    queued: T.writeQueued,
    'already-running': T.writeAlreadyRunning,
    'not-configured': T.writeNotConfigured,
};

const WRITE_TONE: Readonly<
    Record<KpiSheetWriteStatus, KpiSheetOutcome['tone']>
> = {
    queued: 'ok',
    'already-running': 'warning',
    'not-configured': 'error',
};

/** «Записать сейчас»: пояснение сервера (пустое — своё), тон по исходу. */
export const writeOutcome = (result: KpiSheetWriteResult): KpiSheetOutcome => ({
    text: result.message.trim() || WRITE_FALLBACK[result.status],
    tone: WRITE_TONE[result.status],
    details: [],
    notes: result.notes,
});

/** Наблюдение за записью: какие дни, с какого момента и до какого ждать. */
export interface KpiSheetWriteWatch {
    range: KpiSheetDayRange;
    /**
     * Окно ночной записи: даты считал браузер, а воркер — по часам портала,
     * поэтому `range` шире на день с каждой стороны, а записанных дней
     * ждём `need`, а не все дни `range`.
     */
    windowMode: boolean;
    /** Сколько дней окна должно получить попытку (глубина ночной записи). */
    need: number;
    /** Попытки раньше этого момента (ISO) — не наши. */
    since: string;
    /** До какого момента (мс) перечитывать состояние. */
    until: number;
}

/**
 * Запись поставлена или уже идёт — смотреть на дни, пока они не
 * запишутся. Свои даты — они; без дат — окно ночной записи с запасом в
 * день на часовой пояс портала. Часам сервера — запас: попытка чуть
 * раньше нажатия ещё считается нашей; «уже идёт» — запись могла начаться
 * до минуты раньше нажатия.
 */
export const writeWatchOf = (
    result: KpiSheetWriteResult,
    backfillDays: number,
    now: Date,
): KpiSheetWriteWatch | null => {
    if (result.status === KPI_SHEET_WRITE_STATUS.notConfigured) return null;
    const windowMode = !(result.from && result.to);
    const range =
        result.from && result.to
            ? { from: result.from, to: result.to }
            : nightWindowWithSlack(backfillDays, now);
    const slack =
        KPI_SHEET_WATCH.clockSlackMs +
        (result.status === KPI_SHEET_WRITE_STATUS.alreadyRunning
            ? KPI_SHEET_WATCH.runningSlackMs
            : 0);
    return {
        range,
        windowMode,
        need: Math.max(1, backfillDays),
        since: new Date(now.getTime() - slack).toISOString(),
        until: now.getTime() + KPI_SHEET_WATCH.maxMs,
    };
};

const attemptedSince = (day: KpiSheetDay, since: number): boolean => {
    if (!day.attemptedAt) return false;
    const at = Date.parse(day.attemptedAt);
    return Number.isFinite(at) && at >= since;
};

/**
 * Сколько дней окна должно получить попытку среди видимых. Окно шире
 * записи на два дня, и оба лишних могут оказаться видимыми — поэтому из
 * видимой части ждём не больше «видимых минус два» (но хотя бы день).
 */
const windowNeed = (watch: KpiSheetWriteWatch, visible: number): number =>
    Math.min(watch.need, Math.max(1, visible - 2));

/**
 * Запись дошла: свои даты — у каждого видимого дня периода попытка после
 * нажатия (удачная или с ошибкой); окно ночной записи — у `need` дней
 * окна (с поправкой на видимую часть). Видимых дней нет (период в другом
 * месяце) — не дошла: наблюдение кончится по времени.
 */
export const isWriteSettled = (
    days: readonly KpiSheetDay[],
    watch: KpiSheetWriteWatch,
): boolean => {
    const since = Date.parse(watch.since);
    const watched = days.filter(
        day => day.day >= watch.range.from && day.day <= watch.range.to,
    );
    if (watched.length === 0) return false;
    const attempted = watched.filter(day => attemptedSince(day, since)).length;
    return watch.windowMode
        ? attempted >= windowNeed(watch, watched.length)
        : attempted === watched.length;
};
