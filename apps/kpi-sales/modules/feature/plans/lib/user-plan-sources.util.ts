import type { PlanFactSource, PlanTargetsByCode } from '../model';
import type { EnabledPlanIndicator } from './plan-achievement.util';
import { isUserPlanSet } from './user-plan-tiles.util';

/**
 * Какие источники фактов читают планы сотрудника: показатель включён на
 * портале и сотруднику задан план больше нуля (isUserPlanSet) — тем же
 * правилом, что плитки страницы сотрудника (userPlanTiles) и
 * useHasUserPlans. Показатель есть, а плана у сотрудника нет — его источник
 * не нужен.
 */
export const userPlanFactSources = (
    indicators: readonly Pick<EnabledPlanIndicator, 'code' | 'factSource'>[],
    targets: PlanTargetsByCode | undefined,
): ReadonlySet<PlanFactSource> => {
    const sources = new Set<PlanFactSource>();
    if (!targets) return sources;
    indicators.forEach(indicator => {
        if (isUserPlanSet(targets[indicator.code])) {
            sources.add(indicator.factSource);
        }
    });
    return sources;
};
