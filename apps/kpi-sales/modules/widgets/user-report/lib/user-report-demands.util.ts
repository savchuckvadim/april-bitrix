import type { PlanFactSource } from '@/modules/feature/plans/model';
import { chainUsesCallings } from '@/modules/feature/report-conversions/lib/conversion-sources.util';

/** Что нужно знать, чтобы решить, заявлять ли командные звонки. */
export interface UserReportCallingsInput {
    /** Планы на странице видны: доступ есть и планы настроены. */
    plansVisible: boolean;
    /** Источники фактов планов этого сотрудника (userPlanFactSources). */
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
