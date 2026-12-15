import {
    addDays,
    addMonths,
    addWeeks,
    endOfMonth,
    endOfWeek,
    format,
    isAfter,
    isValid,
    parseISO,
    startOfDay,
    startOfMonth,
    startOfWeek,
} from 'date-fns';
import {
    EReportDateMode,
    type ReportPeriod,
} from '../model/types/report/report-type';

/**
 * Быстрые периоды отчёта — день, неделя (с понедельника), календарный
 * месяц — по любой опорной дате: период тот, в который она попадает.
 * Сдвиг — на один такой период; в будущее за сегодня — нельзя.
 */

export type QuickPeriodMode =
    | EReportDateMode.TODAY
    | EReportDateMode.WEEK
    | EReportDateMode.MONTH;

/** Быстрые режимы — в порядке кнопок «День / Неделя / Месяц». */
export const QUICK_PERIOD_MODES: readonly QuickPeriodMode[] = [
    EReportDateMode.TODAY,
    EReportDateMode.WEEK,
    EReportDateMode.MONTH,
];

export const isQuickPeriodMode = (
    mode: EReportDateMode,
): mode is QuickPeriodMode =>
    (QUICK_PERIOD_MODES as readonly EReportDateMode[]).includes(mode);

/** Значение переключателя → быстрый режим (чужие значения отбрасываются). */
export const parseQuickPeriodMode = (value: string): QuickPeriodMode | null =>
    QUICK_PERIOD_MODES.find(mode => mode === value) ?? null;

/** Шаг стрелки: назад или вперёд на один период. */
export type QuickPeriodStep = -1 | 1;

const WEEK_OPTIONS = { weekStartsOn: 1 } as const;
const ISO_DAY = 'yyyy-MM-dd';

export const toIsoDay = (date: Date): string => format(date, ISO_DAY);

/** Опорная дата из строки yyyy-MM-dd; пусто или нераспознанное — null. */
export const parseAnchor = (anchor: string | undefined): Date | null => {
    if (!anchor) return null;
    const parsed = parseISO(anchor);
    return isValid(parsed) ? startOfDay(parsed) : null;
};

/** Границы периода режима, в который попадает дата. */
export const quickPeriodRange = (
    mode: QuickPeriodMode,
    anchor: Date,
): { from: Date; to: Date } => {
    switch (mode) {
        case EReportDateMode.TODAY:
            return { from: startOfDay(anchor), to: startOfDay(anchor) };
        case EReportDateMode.WEEK:
            return {
                from: startOfWeek(anchor, WEEK_OPTIONS),
                to: startOfDay(endOfWeek(anchor, WEEK_OPTIONS)),
            };
        case EReportDateMode.MONTH:
            return {
                from: startOfMonth(anchor),
                to: startOfDay(endOfMonth(anchor)),
            };
    }
};

/** Даты периода режима по опорной дате (yyyy-MM-dd). */
export const quickPeriodDates = (
    mode: QuickPeriodMode,
    anchor: Date,
): { from: string; to: string } => {
    const { from, to } = quickPeriodRange(mode, anchor);
    return { from: toIsoDay(from), to: toIsoDay(to) };
};

const shiftDate = (
    mode: QuickPeriodMode,
    date: Date,
    step: QuickPeriodStep,
): Date => {
    switch (mode) {
        case EReportDateMode.TODAY:
            return addDays(date, step);
        case EReportDateMode.WEEK:
            return addWeeks(date, step);
        case EReportDateMode.MONTH:
            return addMonths(date, step);
    }
};

/** Период содержит сегодняшний день. */
export const isCurrentQuickPeriod = (
    mode: QuickPeriodMode,
    anchor: Date,
    today: Date,
): boolean => {
    const { from, to } = quickPeriodRange(mode, anchor);
    const day = startOfDay(today);
    return !isAfter(from, day) && !isAfter(day, to);
};

/** Стрелка вперёд активна: следующий период начинается не позже сегодня. */
export const canShiftQuickPeriodForward = (
    mode: QuickPeriodMode,
    anchor: Date,
    today: Date,
): boolean => {
    const next = quickPeriodRange(
        mode,
        shiftDate(mode, quickPeriodRange(mode, anchor).from, 1),
    );
    return !isAfter(next.from, startOfDay(today));
};

/**
 * Быстрый период по опорной дате. Период, в который попадает сегодня, —
 * без опорной даты: он «текущий» и при применении считается от сегодня.
 */
export const quickPeriodOf = (
    mode: QuickPeriodMode,
    anchor: Date,
    today: Date,
): ReportPeriod => {
    const dates = quickPeriodDates(mode, anchor);
    return isCurrentQuickPeriod(mode, anchor, today)
        ? { mode, ...dates }
        : { mode, ...dates, anchor: dates.from };
};

/**
 * Опорная дата действующего периода: своя; нет — начало показанного
 * периода (стрелки двигают то, что на экране, даже если вкладка открыта со
 * вчера); нет и его — сегодня.
 */
export const periodAnchor = (
    period: { anchor?: string; from?: string },
    today: Date,
): Date =>
    parseAnchor(period.anchor) ?? parseAnchor(period.from) ?? startOfDay(today);

/**
 * Соседний период того же режима (стрелки). Сдвиг от начала периода;
 * вперёд за сегодня — null (стрелка неактивна).
 */
export const shiftQuickPeriod = (
    mode: QuickPeriodMode,
    anchor: Date,
    step: QuickPeriodStep,
    today: Date,
): ReportPeriod | null => {
    if (step > 0 && !canShiftQuickPeriodForward(mode, anchor, today))
        return null;
    const start = quickPeriodRange(mode, anchor).from;
    return quickPeriodOf(mode, shiftDate(mode, start, step), today);
};

/** Опорная дата показанного периода: у диапазона — его конец, не позже сегодня. */
const shownAnchor = (
    period: Pick<ReportPeriod, 'mode' | 'anchor'> & {
        from: string;
        to: string;
    },
    today: Date,
): Date => {
    if (isQuickPeriodMode(period.mode)) return periodAnchor(period, today);
    const day = startOfDay(today);
    const end = parseAnchor(period.to);
    return end && !isAfter(end, day) ? end : day;
};

/**
 * Смена режима с сохранением показанного периода (а не прыжком на
 * сегодня): день / неделя / месяц — тот, в который попадает опорная дата
 * показанного периода; «Диапазон» — те же даты, что на экране.
 */
export const switchPeriodMode = (
    period: Pick<ReportPeriod, 'mode' | 'anchor'> & {
        from: string;
        to: string;
    },
    mode: EReportDateMode,
    today: Date,
): ReportPeriod =>
    isQuickPeriodMode(mode)
        ? quickPeriodOf(mode, shownAnchor(period, today), today)
        : { mode, from: period.from, to: period.to };
