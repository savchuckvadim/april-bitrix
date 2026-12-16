import type {
    EnabledPlanIndicator,
    ReadyPlansByUser,
} from '@/modules/feature/plans';
import type {
    PlanFactSource,
    PlanTargetsByCode,
} from '@/modules/feature/plans/model';
// Прямые пути, не барель фичи: барель тянет её UI, нужны чистые функции.
import { readyPlanValue } from '@/modules/feature/plans/lib/ready-plans.util';
import { userPlanFactSources } from '@/modules/feature/plans/lib/user-plan-sources.util';
import { chainUsesCallings } from '@/modules/feature/report-conversions/lib/conversion-sources.util';

/** Откуда брать планы сотрудника, чтобы понять, какие факты им нужны. */
export interface UserReportPlanSourcesInput {
    userId: number;
    /** Включённые показатели планов портала. */
    indicators: readonly Pick<EnabledPlanIndicator, 'code' | 'factSource'>[];
    /** Цели из полей пользователя (state.plans.targetsByUser[userId]). */
    targets: PlanTargetsByCode | undefined;
    /**
     * Готовые планы периода отчёта (selectPlansByDayFor); undefined —
     * планы по дням выключены.
     */
    plansByDay: ReadyPlansByUser | undefined;
}

/**
 * Планы сотрудника «код → число» тем же путём, что и у плиток страницы
 * (resolvePlanValue): планы по дням включены — готовые планы периода
 * (округление и «не задан» — как readyPlanValue; цели из полей в этом
 * режиме не грузятся), выключены — цели из полей пользователя.
 */
const userReportPlanTargets = ({
    userId,
    targets,
    plansByDay,
}: UserReportPlanSourcesInput): PlanTargetsByCode | undefined => {
    if (!plansByDay) return targets;
    const ready = plansByDay[userId];
    if (!ready) return undefined;
    return Object.fromEntries(
        Object.keys(ready).map(code => [
            code,
            readyPlanValue(plansByDay, userId, code),
        ]),
    );
};

/**
 * Источники фактов, которые читают планы сотрудника на его странице:
 * показатель включён и план больше нуля (userPlanFactSources) — по готовым
 * планам периода либо по целям, смотря по режиму планов.
 */
export const userReportPlanSources = (
    input: UserReportPlanSourcesInput,
): ReadonlySet<PlanFactSource> =>
    userPlanFactSources(input.indicators, userReportPlanTargets(input));

/** Что нужно знать, чтобы решить, заявлять ли командные звонки. */
export interface UserReportCallingsInput {
    /** Планы на странице видны: доступ есть и планы настроены. */
    plansVisible: boolean;
    /** Источники фактов планов этого сотрудника (userReportPlanSources). */
    planSources: ReadonlySet<PlanFactSource>;
    /** Цепочка merged-конверсий (конверсии менеджера и награды). */
    mergedCodes: readonly string[];
}

/**
 * Нужна ли странице сотрудника командная статистика звонков: её читают
 * плитки звонковых планов (если сотруднику такой план задан) и
 * merged-конверсии (если в цепочке есть звонковые показатели). Иначе —
 * не нужна: лишний тяжёлый расчёт по всей команде на каждый ключ.
 */
export const userReportNeedsCallings = ({
    plansVisible,
    planSources,
    mergedCodes,
}: UserReportCallingsInput): boolean =>
    (plansVisible && planSources.has('calling')) ||
    chainUsesCallings(mergedCodes);
