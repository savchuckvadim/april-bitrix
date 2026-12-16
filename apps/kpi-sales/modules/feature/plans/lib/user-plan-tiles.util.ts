import type {
    EnabledPlanIndicator,
    PlanAchievementCell,
    PlanAchievementRow,
} from './plan-achievement.util';

/**
 * План сотрудника есть: задан и больше нуля. Правило гейта секции
 * (useHasUserPlans), заявки фактов (userPlanFactSources) и плиток «Планов»
 * при планах по дням (userPlanTiles): план 0 там (например, период полного
 * отсутствия) — «плана нет», как цель ≤ 0 из полей пользователя.
 */
export const isUserPlanSet = (
    plan: number | null | undefined,
): plan is number => typeof plan === 'number' && plan > 0;

/** Плитка «Планов» страницы сотрудника: показатель и его ячейка. */
export interface UserPlanTile {
    indicator: EnabledPlanIndicator;
    cell: PlanAchievementCell;
}

/**
 * Есть ли плитка у ячейки. Планы по дням включены — план больше нуля
 * (isUserPlanSet): плитка с готовым планом 0 висела бы «—» со скелетоном,
 * ведь факты под неё не заявляются. Выключены — как на проде: план задан
 * (цель больше нуля), даже если за период он округлился до 0.
 */
const hasUserPlanTile = (
    plan: PlanAchievementCell['plan'],
    byDay: boolean,
): boolean => (byDay ? isUserPlanSet(plan) : plan !== null);

/**
 * Плитки «Планов» на странице сотрудника — показатели, у ячейки которых
 * есть план по правилу режима (hasUserPlanTile, byDay — планы по дням
 * включены). Нет ни одной — секции нет. Колонки планов в таблицах отчёта,
 * итоги и Excel этим фильтром не пользуются.
 */
export const userPlanTiles = (
    indicators: readonly EnabledPlanIndicator[],
    row: PlanAchievementRow | undefined,
    byDay: boolean,
): UserPlanTile[] => {
    if (!row) return [];
    return indicators.flatMap((indicator, index) => {
        const cell = row.cells[index];
        return cell && hasUserPlanTile(cell.plan, byDay)
            ? [{ indicator, cell }]
            : [];
    });
};
