import {
    DIGEST_METRIC_BY_CODE,
    DIGEST_TABLE_METRICS,
    isDigestTaskMetric,
    taskHintLines,
    type DigestCount,
    type DigestEmployee,
    type DigestMetricCode,
    type DigestRow,
    type DigestTasksHintContext,
} from '@/modules/entities/digest';
import {
    breakdownLines,
    reasonLines,
    type NameMap,
} from '../../lib/catalog-names.util';
import { DIGEST_DRILL_HINT_LINE, isDrillableValue } from '../../lib/digest-drill.util';
import { DIGEST_TASKS_PENDING_HINT } from '../../lib/digest-tab-sections';

export type SortDir = 'asc' | 'desc';
export type DigestSortKey = DigestMetricCode | 'name';

export interface DigestSort {
    key: DigestSortKey;
    dir: SortDir;
}

export const DEFAULT_DIGEST_SORT: DigestSort = { key: 'done', dir: 'desc' };

/** Следующее состояние сортировки по клику на колонку. */
export const nextSort = (current: DigestSort, key: DigestSortKey): DigestSort => {
    if (current.key !== key) return { key, dir: key === 'name' ? 'asc' : 'desc' };
    return { key, dir: current.dir === 'desc' ? 'asc' : 'desc' };
};

export const sortDigestRows = (rows: readonly DigestRow[], sort: DigestSort): DigestRow[] => {
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
        if (sort.key === 'name') return sign * a.name.localeCompare(b.name, 'ru');
        const av = a.values[sort.key];
        const bv = b.values[sort.key];
        if (av === null && bv === null) return a.name.localeCompare(b.name, 'ru');
        if (av === null) return 1;
        if (bv === null) return -1;
        return sign * (av - bv) || a.name.localeCompare(b.name, 'ru');
    });
};

/** Метрики-счётчики с разбивкой по типам (для тултипов ячеек). */
const COUNT_FIELDS: Partial<Record<DigestMetricCode, keyof DigestEmployee>> = {
    plannedAtStart: 'plannedAtStart',
    planned: 'planned',
    plannedBeyond: 'plannedBeyond',
    done: 'done',
    notHeld: 'notHeld',
    postponed: 'postponed',
    documents: 'documents',
};

export const countMetricOf = (
    employee: DigestEmployee,
    code: DigestMetricCode,
): DigestCount | null => {
    const field = COUNT_FIELDS[code];
    return field ? (employee[field] as DigestCount) : null;
};

// ---------------------------------------------------------------------
// Колонки и подсказки ячеек
// ---------------------------------------------------------------------

/**
 * Колонки таблицы в порядке показа: задачи Битрикса — только если их
 * считают на портале; скрытые пользователем — нет (во всех вкладках
 * таблицы сразу).
 */
export const visibleTableColumns = (
    tasksShown: boolean,
    hidden: readonly DigestMetricCode[],
): DigestMetricCode[] =>
    DIGEST_TABLE_METRICS.filter(
        code => (tasksShown || !isDigestTaskMetric(code)) && !hidden.includes(code),
    );

export interface DigestColumnOption {
    code: DigestMetricCode;
    label: string;
    /** Полное название, если отличается от подписи колонки. */
    hint: string | null;
    visible: boolean;
}

/** Пункты настройки колонок: все колонки, доступные на портале, с отметкой. */
export const tableColumnOptions = (
    tasksShown: boolean,
    hidden: readonly DigestMetricCode[],
): DigestColumnOption[] =>
    DIGEST_TABLE_METRICS.filter(code => tasksShown || !isDigestTaskMetric(code)).map(code => ({
        code,
        label: DIGEST_METRIC_BY_CODE[code].short,
        hint:
            DIGEST_METRIC_BY_CODE[code].label === DIGEST_METRIC_BY_CODE[code].short
                ? null
                : DIGEST_METRIC_BY_CODE[code].label,
        visible: !hidden.includes(code),
    }));

/** Скрыть/показать колонку: новый список скрытых. */
export const toggleHiddenColumn = (
    hidden: readonly DigestMetricCode[],
    code: DigestMetricCode,
): DigestMetricCode[] =>
    hidden.includes(code) ? hidden.filter(item => item !== code) : [...hidden, code];

/** Что нужно подсказкам ячеек кроме строки сотрудника. */
export interface DigestCellContext {
    names: { types: NameMap; reasons: NameMap };
    tasks: DigestTasksHintContext;
    /** Задачи ещё считаются (дайджест по частям): в колонках задач «…». */
    tasksPending: boolean;
}

/** Ячейка ждёт раздел задач: вместо числа и «—» — «…», без перехода к списку. */
export const isPendingCell = (code: DigestMetricCode, context: DigestCellContext): boolean =>
    context.tasksPending && isDigestTaskMetric(code);

/** Строки подсказки к числу сотрудника: разбивка, причины, задачи, «нажмите». */
export const cellLinesOf = (
    row: DigestRow,
    code: DigestMetricCode,
    context: DigestCellContext,
): string[] => {
    if (isPendingCell(code, context)) return [DIGEST_TASKS_PENDING_HINT];
    const lines = isDigestTaskMetric(code)
        ? taskHintLines(code, row.employee.tasks, context.tasks)
        : countLinesOf(row.employee, code, context.names);
    return isDrillableValue(code, row.values[code]) ? [...lines, DIGEST_DRILL_HINT_LINE] : lines;
};

const countLinesOf = (
    employee: DigestEmployee,
    code: DigestMetricCode,
    names: DigestCellContext['names'],
): string[] => {
    const count = countMetricOf(employee, code);
    const lines = count ? breakdownLines(count, names.types) : [];
    if (code === 'notHeld') {
        lines.push(
            ...reasonLines(employee.noresultReasons, names.reasons).map(
                line => `причина — ${line}`,
            ),
        );
    }
    return lines;
};
