/**
 * Подсказки к числам колонок задач Битрикса: определение колонки и разбивка
 * по частям. Тексты — данные рядом с правилом (подсказка рисуется
 * HintTooltip как есть). Время — в часовом поясе браузера (у фронта нет
 * пояса портала; у пользователей портала он обычно совпадает).
 */
import { format } from 'date-fns';
import type { DigestTasksCounters, DigestTasksMeta } from '../model';
import type { DigestTaskMetricCode } from './digest-catalog';
import { toIsoDay } from './digest-period.util';

/** Общая строка всех подсказок задач. */
export const DIGEST_TASKS_SCOPE_LINE =
    'Задачи группы обзвона в Битриксе, ответственный — сотрудник.';

export const DIGEST_TASKS_NOT_COUNTED_LINE =
    'Задачи по сотруднику не посчитаны — причина в предупреждениях над отчётом.';

/** Что нужно подсказке кроме самих чисел. */
export interface DigestTasksHintContext {
    meta: Pick<DigestTasksMeta, 'dayStart' | 'computedAt'> | null;
    /** День дайджеста, YYYY-MM-DD. */
    date: string;
    /** День уже прошёл (не сегодня) — числа «сейчас» верны на момент подсчёта. */
    isPastDay: boolean;
}

const parseIso = (iso: string | null | undefined): Date | null => {
    if (!iso) return null;
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? null : date;
};

/** «09:00» из ISO-момента; нет момента — null. */
export const formatTimeOfIso = (iso: string | null | undefined): string | null => {
    const date = parseIso(iso);
    return date ? format(date, 'HH:mm') : null;
};

/** Момент относительно дня дайджеста: в тот же день — «18:05», иначе «12.12 09:40». */
export const formatMomentOfDay = (iso: string | null | undefined, day: string): string | null => {
    const date = parseIso(iso);
    if (!date) return null;
    return toIsoDay(date) === day ? format(date, 'HH:mm') : format(date, 'dd.MM HH:mm');
};

const morningLines = (
    tasks: DigestTasksCounters,
    dayStart: string | null,
): string[] => {
    if (!tasks.morning) {
        const start = dayStart ? ` (начало в ${dayStart})` : '';
        return [`Рабочий день ещё не начался${start} — «С утра» появится после его начала.`];
    }
    const when = dayStart ? ` (${dayStart})` : '';
    return [
        `Задачи, открытые в начале рабочего дня${when} со сроком на этот день. ` +
            `Из них поставлено ночью/до начала дня: ${tasks.morning.night}.`,
    ];
};

const everLine = ({ ever }: DigestTasksCounters): string =>
    'Срок хоть раз стоял на этот день, даже если потом перенесли. ' +
    `С утра ${ever.morning} · поставлено днём ${ever.addedCreated} · ` +
    `перенесено на этот день ${ever.addedMovedIn} · были только до начала дня ${ever.beforeStart}. ` +
    `Потом перенесены на другие дни: ${ever.movedAway}.`;

const nowLine = ({ now }: DigestTasksCounters, context: DigestTasksHintContext): string => {
    const base =
        'Срок сейчас в этом дне. ' +
        `Закрыто в этот день ${now.closedInDay} · закрыто позже ${now.closedLater} · открыто ${now.open}.`;
    const computed = context.isPastDay
        ? formatMomentOfDay(context.meta?.computedAt, context.date)
        : null;
    return computed ? `${base} На момент подсчёта ${computed}.` : base;
};

const closedLine = ({ closed }: DigestTasksCounters): string =>
    'Закрыто в этот день. ' +
    `Со сроком на этот день ${closed.inDay} · старые просроченные ${closed.overdue} · ` +
    `на будущее ${closed.future} · без срока ${closed.noDeadline}.`;

/** Строки подсказки к числу колонки задач; задачи не посчитаны — пояснение. */
export const taskHintLines = (
    code: DigestTaskMetricCode,
    tasks: DigestTasksCounters | null | undefined,
    context: DigestTasksHintContext,
): string[] => {
    if (!tasks) return [DIGEST_TASKS_NOT_COUNTED_LINE, DIGEST_TASKS_SCOPE_LINE];
    const dayStart = formatTimeOfIso(context.meta?.dayStart);
    const main: Record<DigestTaskMetricCode, () => string[]> = {
        tasksMorning: () => morningLines(tasks, dayStart),
        tasksEver: () => [everLine(tasks)],
        tasksNow: () => [nowLine(tasks, context)],
        tasksClosed: () => [closedLine(tasks)],
    };
    return [...main[code](), DIGEST_TASKS_SCOPE_LINE];
};
