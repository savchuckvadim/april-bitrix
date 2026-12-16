/**
 * Сборка строк достижения планов: план (пересчитан на выбранный период) /
 * факт / % / ожидаемое сейчас. Чистые функции — UI и Excel-сборка
 * потребляют одинаково. Агрегация секций (отдел/группа) = Σ планов и
 * Σ фактов сотрудников (решение: план отдела = сумма планов людей).
 */
import type {
    PlanIndicatorConfig,
    PlanIndicatorMeta,
    PlanTargetsByCode,
} from '../model';
import type { PlansLoadStatus } from '../model/plans-slice';
import type {
    ReadyPlansByUser,
    ReadyPlansStatus,
    ReadyPlansStatusByUser,
} from '../model/plans-by-day.types';
import { expectedShare } from './plan-period.util';
import {
    aggregatePlanGap,
    readyPlanGap,
    resolvePlanValue,
} from './ready-plans.util';
import {
    PlanFactSources,
    planFact,
    planFactGap,
    type PlanFactGap,
} from './plan-fact.util';

/** Включённый показатель с готовым отображаемым именем. */
export interface EnabledPlanIndicator extends PlanIndicatorMeta {
    displayName: string;
    periodType: PlanIndicatorConfig['periodType'];
}

/** Ячейка достижения: показатель × сотрудник (или агрегат). */
export interface PlanAchievementCell {
    code: string;
    /** План на выбранный период; null — не задан. */
    plan: number | null;
    /** Факт; null — источник ещё не готов (грузится или не загрузился): «—», не 0. */
    fact: number | null;
    /** Почему факта нет (только при fact === null): грузится или не загрузился. */
    factGap?: PlanFactGap;
    /** Достижение в долях (0.84); null — план не задан/нулевой или факта нет. */
    percent: number | null;
    /**
     * Почему плана нет (только при plan === null, планы по дням): готовые
     * планы сотрудника дозапрашиваются или не загрузились — «загружаем» /
     * «планы не загрузились», а не «план не задан».
     */
    planGap?: ReadyPlansStatus;
}

export interface PlanAchievementRow {
    userId: number;
    userName: string;
    cells: PlanAchievementCell[];
}

/** Включённые показатели каталога + их портальные имена/периоды. */
export const enabledIndicators = (
    catalog: PlanIndicatorMeta[],
    configs: PlanIndicatorConfig[],
): EnabledPlanIndicator[] =>
    configs
        .filter(config => config.enabled)
        .flatMap(config => {
            const meta = catalog.find(item => item.code === config.code);
            if (!meta) return [];
            return [
                {
                    ...meta,
                    displayName: config.customName || meta.defaultName,
                    periodType: config.periodType,
                },
            ];
        });

/**
 * Коды включённых показателей, когда данные планов загружены. Не
 * загружены (ещё не грузили, грузятся, ошибка) — null: «неизвестно»,
 * а не «ничего не включено».
 */
export const loadedEnabledPlanCodes = (
    status: PlansLoadStatus,
    catalog: PlanIndicatorMeta[],
    configs: PlanIndicatorConfig[],
): ReadonlySet<string> | null =>
    status === 'ready'
        ? new Set(enabledIndicators(catalog, configs).map(item => item.code))
        : null;

/**
 * Достижение одного сотрудника по включённым показателям. План — готовое
 * число бэка при планах по дням (plansByDay), иначе цель из полей
 * пользователя, пересчитанная на период. Готовых планов сотрудника ещё
 * нет (дозапрос упал, идёт или не начался — planStatus, readyPlanGap) — у
 * ячеек planGap, а не «план не задан».
 */
export const buildUserAchievementCells = (
    indicators: EnabledPlanIndicator[],
    targets: PlanTargetsByCode | undefined,
    sources: PlanFactSources,
    userId: number,
    fromISO: string,
    toISO: string,
    plansByDay?: ReadyPlansByUser,
    planStatus?: ReadyPlansStatusByUser,
): PlanAchievementCell[] => {
    const planGap = readyPlanGap(plansByDay, planStatus, userId);
    return indicators.map(indicator => {
        const plan = resolvePlanValue(
            plansByDay,
            userId,
            indicator,
            targets?.[indicator.code] ?? null,
            fromISO,
            toISO,
        );
        const fact = planFact(sources, indicator, userId);
        const factGap = planFactGap(sources, indicator);
        return {
            code: indicator.code,
            plan,
            fact,
            percent: plan && fact !== null ? fact / plan : null,
            ...(factGap ? { factGap } : {}),
            ...(planGap && plan === null ? { planGap } : {}),
        };
    });
};

/** Причина отсутствия факта у агрегата: «грузится» важнее «не загрузился». */
const aggregateGap = (
    gaps: readonly (PlanFactGap | undefined)[],
): PlanFactGap => (gaps.includes('pending') ? 'pending' : 'failed');

/**
 * Агрегат ячеек (секция/итого): Σ планов (заданных) и Σ фактов. Нет факта
 * хоть у одного сотрудника (источник не готов) — нет и суммы: неполная
 * сумма выглядела бы настоящей. Так же с планом: чей-то план неизвестен
 * (planGap) — суммы плана нет, причина та же.
 */
export const aggregateCells = (
    indicators: EnabledPlanIndicator[],
    rows: PlanAchievementRow[],
): PlanAchievementCell[] =>
    indicators.map((indicator, index) => {
        let planSum = 0;
        let hasPlan = false;
        let factSum = 0;
        const gaps: (PlanFactGap | undefined)[] = [];
        const planGaps: (ReadyPlansStatus | undefined)[] = [];
        rows.forEach(row => {
            const cell = row.cells[index];
            if (!cell) return;
            if (cell.fact === null) gaps.push(cell.factGap);
            else factSum += cell.fact;
            planGaps.push(cell.planGap);
            if (cell.plan !== null) {
                planSum += cell.plan;
                hasPlan = true;
            }
        });
        const planGap = aggregatePlanGap(planGaps);
        const plan =
            !planGap && hasPlan ? Math.round(planSum * 100) / 100 : null;
        const withPlanGap = planGap ? { planGap } : {};
        if (gaps.length) {
            return {
                code: indicator.code,
                plan,
                fact: null,
                percent: null,
                factGap: aggregateGap(gaps),
                ...withPlanGap,
            };
        }
        return {
            code: indicator.code,
            plan,
            fact: Math.round(factSum * 100) / 100,
            percent: plan ? factSum / plan : null,
            ...withPlanGap,
        };
    });

/** Ожидаемая доля выполнения к «сейчас» для выбранного периода отчёта. */
export const planExpectedShare = (fromISO: string, toISO: string): number =>
    expectedShare(fromISO, toISO);

/**
 * Чьи планы видны: с PLANS_VIEW_ALL — все сотрудники отчёта, рядовому —
 * только его собственная строка.
 */
export const planScopeUserIds = (
    visibleUserIds: readonly number[],
    canViewAll: boolean,
    currentUserId: number,
): number[] =>
    canViewAll
        ? [...visibleUserIds]
        : visibleUserIds.filter(id => id === currentUserId);

/**
 * Только сотрудники, у которых задан хотя бы один план: остальные в
 * отчёте планов не участвуют (ни в таблицах, ни в Excel). План неизвестен
 * (planGap — дозапрос идёт или упал) — строка остаётся: её ячейки скажут
 * «планы не загрузились», а не пропадут молча.
 */
export const rowsWithAnyPlan = (
    rows: PlanAchievementRow[],
): PlanAchievementRow[] =>
    rows.filter(row =>
        row.cells.some(
            cell => cell.plan !== null || cell.planGap !== undefined,
        ),
    );

/**
 * Есть ли среди строк неизвестные планы (дозапрос готовых планов упал,
 * идёт или не начался): такие планы в Excel не пишем — «—» там значит
 * «план не задан».
 */
export const hasUnknownPlans = (rows: readonly PlanAchievementRow[]): boolean =>
    rows.some(row => row.cells.some(cell => cell.planGap !== undefined));

/**
 * Показатели, у которых хоть у одного сотрудника нет факта (источник не
 * готов): в рейтинг они не идут — «0 %» на месте загрузки читался бы как
 * провал плана.
 */
const pendingIndicatorCodes = (
    indicators: EnabledPlanIndicator[],
    rows: PlanAchievementRow[],
): ReadonlySet<string> =>
    new Set(
        indicators
            .filter((_indicator, index) =>
                rows.some(row => row.cells[index]?.fact === null),
            )
            .map(indicator => indicator.code),
    );

/**
 * Датасет «победители по % достижения» для EntityRatingChart
 * (values = проценты выполнения; без плана — строка не участвует).
 * Показатели без факта (источник не готов) в рейтинг не идут.
 */
export const buildPlanRatingDataset = (
    indicators: EnabledPlanIndicator[],
    rows: PlanAchievementRow[],
): {
    actions: { code: string; name: string }[];
    rows: {
        userId: number;
        name: string;
        values: Record<string, number>;
    }[];
} => {
    const pending = pendingIndicatorCodes(indicators, rows);
    return {
        actions: indicators
            .filter(indicator => !pending.has(indicator.code))
            .map(indicator => ({
                code: indicator.code,
                name: indicator.displayName,
            })),
        rows: rows
            .filter(row => row.cells.some(cell => cell.percent !== null))
            .map(row => ({
                userId: row.userId,
                name: row.userName,
                values: Object.fromEntries(
                    row.cells
                        .filter(cell => !pending.has(cell.code))
                        .map(cell => [
                            cell.code,
                            cell.percent === null
                                ? 0
                                : Math.round(cell.percent * 1000) / 10,
                        ]),
                ),
            })),
    };
};
