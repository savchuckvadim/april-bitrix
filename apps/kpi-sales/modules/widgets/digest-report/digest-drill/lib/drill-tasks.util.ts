/**
 * Задачи за числом в виде строк экрана и переключатели разбивки колонки
 * (они же `part` ручки списка). Числа у переключателей — из счётчиков
 * дайджеста, без запроса.
 */
import {
    DIGEST_TASK_PARTS,
    formatMomentOfDay,
    type DigestTaskMetric,
    type DigestTaskPart,
    type DigestTaskRow,
    type DigestTasksCounters,
} from '@/modules/entities/digest';
import { parseCrmRefs, type CrmRefLink } from '../../lib/digest-crm-refs.util';
import { searchTextOf } from './drill-list.util';

/** Вся колонка или одна её часть. */
export const DRILL_PART_ALL = 'all';
export type DrillPartValue = typeof DRILL_PART_ALL | DigestTaskPart;

export interface DrillPartOption {
    value: DrillPartValue;
    label: string;
    /** Число из счётчиков; нет — не показываем. */
    count: number | null;
}

type PartDef = {
    part: DigestTaskPart;
    label: string;
    countOf: (tasks: DigestTasksCounters) => number | null;
};

const PARTS_OF_METRIC: Record<DigestTaskMetric, readonly PartDef[]> = {
    morning: [
        {
            part: 'morning:night',
            label: 'Поставлены ночью/до начала дня',
            countOf: tasks => tasks.morning?.night ?? null,
        },
    ],
    ever: [
        { part: 'ever:morning', label: 'С утра', countOf: tasks => tasks.ever.morning },
        {
            part: 'ever:addedCreated',
            label: 'Поставлены днём',
            countOf: tasks => tasks.ever.addedCreated,
        },
        {
            part: 'ever:addedMovedIn',
            label: 'Перенесены на этот день',
            countOf: tasks => tasks.ever.addedMovedIn,
        },
        {
            part: 'ever:beforeStart',
            label: 'Были только до начала дня',
            countOf: tasks => tasks.ever.beforeStart,
        },
        {
            part: 'ever:movedAway',
            label: 'Потом перенесены на другие дни',
            countOf: tasks => tasks.ever.movedAway,
        },
    ],
    now: [
        {
            part: 'now:closedInDay',
            label: 'Закрыты в этот день',
            countOf: tasks => tasks.now.closedInDay,
        },
        { part: 'now:closedLater', label: 'Закрыты позже', countOf: tasks => tasks.now.closedLater },
        { part: 'now:open', label: 'Открыты', countOf: tasks => tasks.now.open },
    ],
    closed: [
        {
            part: 'closed:inDay',
            label: 'Со сроком на этот день',
            countOf: tasks => tasks.closed.inDay,
        },
        {
            part: 'closed:overdue',
            label: 'Старые просроченные',
            countOf: tasks => tasks.closed.overdue,
        },
        { part: 'closed:future', label: 'На будущее', countOf: tasks => tasks.closed.future },
        { part: 'closed:noDeadline', label: 'Без срока', countOf: tasks => tasks.closed.noDeadline },
    ],
};

const totalOf = (metric: DigestTaskMetric, tasks: DigestTasksCounters): number | null => {
    if (metric === 'morning') return tasks.morning?.total ?? null;
    return tasks[metric].total;
};

/** Переключатели разбивки колонки: «Все» и части с числами. */
export const taskPartOptions = (
    metric: DigestTaskMetric,
    tasks: DigestTasksCounters | null | undefined,
): DrillPartOption[] => [
    { value: DRILL_PART_ALL, label: 'Все', count: tasks ? totalOf(metric, tasks) : null },
    ...PARTS_OF_METRIC[metric].map(def => ({
        value: def.part,
        label: def.label,
        count: tasks ? def.countOf(tasks) : null,
    })),
];

/** Подпись переключателя: «Поставлены днём · 101». */
export const partOptionLabel = (option: DrillPartOption): string =>
    option.count === null ? option.label : `${option.label} · ${option.count}`;

const PART_VALUES = new Set<string>([DRILL_PART_ALL, ...DIGEST_TASK_PARTS]);

/** Значение переключателя (строка из чипов) — «Все» или известная часть. */
export const isDrillPartValue = (value: string): value is DrillPartValue => PART_VALUES.has(value);

/** part для ручки: «Все» — без разбивки. */
export const partOfValue = (value: DrillPartValue): DigestTaskPart | undefined =>
    value === DRILL_PART_ALL ? undefined : value;

export interface DrillTaskView {
    key: number;
    title: string;
    url: string;
    deadlineNow: string;
    deadlineAtStart: string;
    createdAt: string;
    closedAt: string;
    crm: CrmRefLink[];
    searchText: string;
}

const momentOrDash = (iso: string | null, date: string): string =>
    formatMomentOfDay(iso, date) ?? '—';

/** Строки экрана: моменты — в день дайджеста «HH:mm», иначе «dd.MM HH:mm». */
export const buildDrillTaskViews = (rows: readonly DigestTaskRow[], date: string): DrillTaskView[] =>
    rows.map(row => {
        const title = row.title || `Задача №${row.id}`;
        return {
            key: row.id,
            title,
            url: row.url,
            deadlineNow: row.deadlineNow ? momentOrDash(row.deadlineNow, date) : 'без срока',
            deadlineAtStart: momentOrDash(row.deadlineAtStart, date),
            createdAt: momentOrDash(row.createdAt, date),
            closedAt: row.closedAt ? momentOrDash(row.closedAt, date) : 'открыта',
            crm: parseCrmRefs(row.crm),
            searchText: searchTextOf([title, row.id]),
        };
    });

const messageOf = (value: unknown): string | null => {
    if (typeof value !== 'object' || value === null) return null;
    if (!('message' in value)) return null;
    return typeof value.message === 'string' && value.message.trim() ? value.message : null;
};

/** Ответ бэка с объяснением (например, задачи выключены на портале). */
const backendMessageOf = (error: unknown): string | null => {
    if (typeof error !== 'object' || error === null || !('response' in error)) return null;
    const response = error.response;
    if (typeof response !== 'object' || response === null || !('data' in response)) return null;
    return messageOf(response.data);
};

const HAS_CYRILLIC = /[а-яё]/i;

/**
 * Текст ошибки загрузки задач для экрана: объяснение бэка, если оно
 * по-русски, иначе общий текст (сырые коды и английские сообщения не
 * показываем).
 */
export const taskLoadErrorText = (error: unknown): string => {
    const message = backendMessageOf(error) ?? messageOf(error);
    return message && HAS_CYRILLIC.test(message)
        ? message
        : 'Не удалось загрузить задачи. Попробуйте ещё раз.';
};
