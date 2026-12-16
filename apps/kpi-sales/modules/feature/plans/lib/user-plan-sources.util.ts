import type { PlanFactSource, PlanTargetsByCode } from '../model';
import type { EnabledPlanIndicator } from './plan-achievement.util';

/**
 * Какие источники фактов читают планы сотрудника: показатель включён на
 * портале и сотруднику задан план больше нуля — как у плиток страницы
 * сотрудника (рисуются только ячейки с планом) и useHasUserPlans. Показатель
 * есть, а плана у сотрудника нет — его источник не нужен.
 */
export const userPlanFactSources = (
    indicators: readonly Pick<EnabledPlanIndicator, 'code' | 'factSource'>[],
    targets: PlanTargetsByCode | undefined,
): ReadonlySet<PlanFactSource> => {
    const sources = new Set<PlanFactSource>();
    if (!targets) return sources;
    indicators.forEach(indicator => {
        const target = targets[indicator.code];
        if (target !== null && target !== undefined && target > 0) {
            sources.add(indicator.factSource);
        }
    });
    return sources;
};
