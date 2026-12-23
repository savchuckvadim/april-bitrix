/**
 * Метрики дайджеста: строки по сотрудникам, рейтинги, средние по отделу и
 * по всем, сравнение сотрудника со средними. Чистые функции — покрыты
 * vitest без стора.
 */
import type { StructureSection } from '@/modules/entities/department';
import type {
    DigestCalls,
    DigestCounters,
    DigestEmployee,
    DigestSummary,
    DigestTasksCounters,
} from '../model';
import {
    DIGEST_CALL_TYPE_CODES,
    DIGEST_METRIC_BY_CODE,
    DIGEST_METRICS,
    DigestMetricCode,
    isDigestTaskMetric,
} from './digest-catalog';
import { taskMetricValues } from './digest-tasks.util';

export type DigestMetricValues = Record<DigestMetricCode, number | null>;

export interface DigestRow {
    userId: number;
    name: string;
    values: DigestMetricValues;
    employee: DigestEmployee;
}

/** Сумма разбивки по кодам звонковых типов. */
export const callTypesTotal = (byType: Record<string, number>): number =>
    DIGEST_CALL_TYPE_CODES.reduce((sum, code) => sum + (byType[code] ?? 0), 0);

const ratio = (numerator: number, denominator: number): number | null =>
    denominator > 0 ? numerator / denominator : null;

/** Звонки и эфир: «Ø все» делится на сотрудников со звонками (callsUsersCount). */
const isCallsMetric = (code: DigestMetricCode): boolean =>
    code === 'callsCount' || code === 'airtimeMinutes';

/**
 * Метрики, у которых может не быть значения у части сотрудников (звонки
 * недоступны, задачи не посчитаны): сумма — только по тем, у кого есть,
 * ни у кого нет — «—»; среднее — на сотрудника со значением.
 */
const isOptionalMetric = (code: DigestMetricCode): boolean =>
    isCallsMetric(code) || isDigestTaskMetric(code);

const callsValues = (calls: DigestCalls | null) => ({
    callsCount: calls ? calls.callsCount : null,
    airtimeMinutes: calls ? Math.round(calls.airtimeSeconds / 60) : null,
});

/** Значения метрик из счётчиков (сотрудник или сводка); задачи — если посчитаны. */
export const metricValuesOf = (
    counters: DigestCounters,
    calls: DigestCalls | null,
    tasks?: DigestTasksCounters | null,
): DigestMetricValues => {
    // «Просрочено» в отработанное не входит: честных данных о просрочке нет.
    const worked =
        counters.done.total + counters.notHeld.total + counters.postponed.total;
    return {
        plannedAtStart: counters.plannedAtStart.total,
        worked,
        done: counters.done.total,
        notHeld: counters.notHeld.total,
        postponed: counters.postponed.total,
        planned: counters.planned.total,
        plannedBeyond: counters.plannedBeyond.total,
        documents: counters.documents.total,
        sales: counters.sales,
        refusals: counters.refusals,
        resultRate: ratio(counters.done.total, worked),
        planCompletion: ratio(worked, counters.plannedAtStart.total),
        planResultRate: ratio(counters.done.total, counters.plannedAtStart.total),
        ...callsValues(calls),
        ...taskMetricValues(tasks),
    };
};

export const buildDigestRows = (employees: readonly DigestEmployee[]): DigestRow[] =>
    employees.map(employee => ({
        userId: employee.userId,
        name: employee.name,
        values: metricValuesOf(employee, employee.calls, employee.tasks),
        employee,
    }));

export const filterRowsByUsers = (
    rows: readonly DigestRow[],
    userIds: ReadonlySet<number>,
): DigestRow[] => rows.filter(row => userIds.has(row.userId));

/** Суммарные значения выборки (счётчики складываются, доли — из сумм). */
export const sumRows = (rows: readonly DigestRow[]): DigestMetricValues => {
    const total = emptyMetricValues();
    const present = new Set<DigestMetricCode>();
    for (const row of rows) {
        for (const metric of DIGEST_METRICS) {
            if (metric.kind === 'percent') continue;
            const value = row.values[metric.code];
            if (value === null) continue;
            present.add(metric.code);
            total[metric.code] = (total[metric.code] ?? 0) + value;
        }
    }
    for (const metric of DIGEST_METRICS) {
        if (isOptionalMetric(metric.code) && !present.has(metric.code)) {
            total[metric.code] = null;
        }
    }
    total.resultRate = ratio(total.done ?? 0, total.worked ?? 0);
    total.planCompletion = ratio(total.worked ?? 0, total.plannedAtStart ?? 0);
    total.planResultRate = ratio(total.done ?? 0, total.plannedAtStart ?? 0);
    return total;
};

const emptyMetricValues = (): DigestMetricValues =>
    Object.fromEntries(
        DIGEST_METRICS.map(metric => [metric.code, metric.kind === 'percent' ? null : 0]),
    ) as DigestMetricValues;

// ---------------------------------------------------------------------
// Рейтинги
// ---------------------------------------------------------------------

export interface DigestRankEntry {
    userId: number;
    name: string;
    value: number;
    /** 1 — лучший; равные значения делят место. */
    rank: number;
}

/** База метрики для порога участия (доли считаются от знаменателя). */
const ratingBaseOf = (row: DigestRow, code: DigestMetricCode): number => {
    if (code === 'resultRate') return row.values.worked ?? 0;
    if (code === 'planCompletion' || code === 'planResultRate') {
        return row.values.plannedAtStart ?? 0;
    }
    return 1;
};

/** Рейтинг по метрике: убывание, ничьи делят место, без значений — вне рейтинга. */
export const rankByMetric = (
    rows: readonly DigestRow[],
    code: DigestMetricCode,
): DigestRankEntry[] => {
    const minBase = DIGEST_METRIC_BY_CODE[code].ratingMinBase ?? 0;
    const entries = rows
        .filter(row => row.values[code] !== null && ratingBaseOf(row, code) >= minBase)
        .map(row => ({
            userId: row.userId,
            name: row.name,
            value: row.values[code] as number,
            rank: 0,
        }))
        .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'ru'));
    entries.forEach((entry, index) => {
        const prev = entries[index - 1];
        entry.rank = prev && prev.value === entry.value ? prev.rank : index + 1;
    });
    return entries;
};

/** Датасет для EntityRatingChart (проценты → 0..100, null → 0). */
export const buildDigestRatingDataset = (
    rows: readonly DigestRow[],
    codes: readonly DigestMetricCode[],
): {
    actions: { code: string; name: string }[];
    rows: { userId: number; name: string; values: Record<string, number> }[];
} => ({
    actions: codes.map(code => ({
        code,
        name: DIGEST_METRIC_BY_CODE[code].label,
    })),
    rows: rows.map(row => ({
        userId: row.userId,
        name: row.name,
        values: Object.fromEntries(
            codes.map(code => {
                const value = row.values[code] ?? 0;
                const isPercent = DIGEST_METRIC_BY_CODE[code].kind === 'percent';
                return [code, isPercent ? Math.round(value * 100) : value];
            }),
        ),
    })),
});

// ---------------------------------------------------------------------
// Средние
// ---------------------------------------------------------------------

export interface DigestAverages {
    /** Ø по сотрудникам секции (отдел/группа), ключ — id секции. */
    bySection: Record<string, DigestMetricValues>;
    /** Ø по текущей выборке. */
    selection: DigestMetricValues;
    /** Ø по всем ответственным портала (summary бэка); null — нет сводки. */
    all: DigestMetricValues | null;
    /**
     * «Ø все» ещё считается: раздел задач не готов, а от «Просрочено
     * сейчас» зависит состав делителя (summary.usersCount) — счётчики,
     * кроме звонков, показываются «…», а не «—» и не другим числом.
     */
    allPending: boolean;
}

/** Ø по строкам: счётчики — на сотрудника, доли — из сумм. */
export const averageOfRows = (rows: readonly DigestRow[]): DigestMetricValues => {
    const total = sumRows(rows);
    const count = rows.length;
    const result = { ...total };
    for (const metric of DIGEST_METRICS) {
        if (metric.kind === 'percent') continue;
        const value = total[metric.code];
        if (value === null) continue;
        const divisor = isOptionalMetric(metric.code)
            ? rows.filter(row => row.values[metric.code] !== null).length
            : count;
        result[metric.code] = divisor > 0 ? value / divisor : null;
    }
    return result;
};

/**
 * Ø по всему порталу из сводки бэка. Делитель: звонки — сотрудники со
 * звонками, остальное — состав сводки (null, пока считаются задачи, — «—»).
 */
export const averageOfSummary = (summary: DigestSummary): DigestMetricValues => {
    const totals = metricValuesOf(summary.totals, summary.calls, summary.tasks);
    const result = { ...totals };
    for (const metric of DIGEST_METRICS) {
        if (metric.kind === 'percent') continue;
        const value = totals[metric.code];
        if (value === null) continue;
        const divisor = isCallsMetric(metric.code)
            ? summary.callsUsersCount
            : summary.usersCount;
        result[metric.code] = divisor !== null && divisor > 0 ? value / divisor : null;
    }
    return result;
};

/**
 * Средние: по секциям, по выборке и по всем. `tasksPending` — раздел задач
 * ещё считается (см. DigestAverages.allPending).
 */
export const buildDigestAverages = (
    rows: readonly DigestRow[],
    sections: readonly StructureSection[],
    summary: DigestSummary | null,
    tasksPending = false,
): DigestAverages => ({
    bySection: Object.fromEntries(
        sections.map(section => [
            section.id,
            averageOfRows(filterRowsByUsers(rows, new Set(section.userIds))),
        ]),
    ),
    selection: averageOfRows(rows),
    all: summary ? averageOfSummary(summary) : null,
    allPending: tasksPending && summary !== null,
});

/**
 * «Ø все» метрики ещё считается — показывать «…». Только счётчики с
 * делителем-составом: доли считаются из сумм, у звонков свой делитель.
 */
export const isAllAveragePending = (
    averages: DigestAverages,
    code: DigestMetricCode,
): boolean =>
    averages.allPending &&
    DIGEST_METRIC_BY_CODE[code].kind !== 'percent' &&
    !isCallsMetric(code);

/** Секция (отдел), в которой состоит сотрудник. */
export const sectionOfUser = (
    sections: readonly StructureSection[],
    userId: number,
): StructureSection | null =>
    sections.find(section => section.userIds.includes(userId)) ?? null;

export interface DigestComparison {
    code: DigestMetricCode;
    value: number | null;
    dept: number | null;
    all: number | null;
    /** «Ø все» ещё считается (isAllAveragePending) — «…» без дельты. */
    allPending: boolean;
    /** Отклонение от Ø отдела в процентах; null — нет базы. */
    deltaDeptPct: number | null;
    deltaAllPct: number | null;
}

const deltaPct = (value: number | null, base: number | null): number | null =>
    value === null || base === null || base === 0 ? null : ((value - base) / base) * 100;

/** Сравнение сотрудника со средними по его отделу и по всем. */
export const compareToAverages = (
    row: DigestRow,
    averages: DigestAverages,
    sections: readonly StructureSection[],
    codes: readonly DigestMetricCode[],
): DigestComparison[] => {
    const section = sectionOfUser(sections, row.userId);
    const dept = section ? averages.bySection[section.id] : null;
    return codes.map(code => {
        const value = row.values[code];
        const deptAvg = dept ? dept[code] : null;
        const allPending = isAllAveragePending(averages, code);
        const allAvg = averages.all && !allPending ? averages.all[code] : null;
        return {
            code,
            value,
            dept: deptAvg,
            all: allAvg,
            allPending,
            deltaDeptPct: deltaPct(value, deptAvg),
            deltaAllPct: deltaPct(value, allAvg),
        };
    });
};
