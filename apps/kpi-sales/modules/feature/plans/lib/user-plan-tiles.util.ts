import type {
    ReadyPlansByUser,
    ReadyPlansStatusByUser,
} from '../model/plans-by-day.types';
import type {
    EnabledPlanIndicator,
    PlanAchievementCell,
    PlanAchievementRow,
} from './plan-achievement.util';
import { readyPlanGap, readyPlanValue } from './ready-plans.util';

/**
 * План сотрудника есть: задан и больше нуля. Правило гейта секции
 * (useHasUserPlans), заявки фактов (userPlanFactSources) и плиток «Планов»
 * при планах по дням (userPlanTiles): план 0 там (например, период полного
 * отсутствия) — «плана нет», как цель ≤ 0 из полей пользователя.
 */
export const isUserPlanSet = (
    plan: number | null | undefined,
): plan is number => typeof plan === 'number' && plan > 0;

/**
 * Гейт секции «Планы» страницы сотрудника при планах по дням: хоть по
 * одному показателю план больше нуля. Готовые планы не загрузились
 * (failed) — секция тоже есть: её плитки скажут «планы не загрузились», а
 * не пропадут молча. План ещё неизвестен (loading: первый дозапрос идёт
 * или не начался) — секции ещё нет, «не задан» она не скажет; повтор
 * упавшего статус failed не снимает (ensureReadyPlans), поэтому на повторе
 * секция не мигает.
 */
export const hasReadyUserPlans = (
    plansByDay: ReadyPlansByUser,
    planStatus: ReadyPlansStatusByUser | undefined,
    userId: number,
    codes: readonly string[],
): boolean => {
    if (readyPlanGap(plansByDay, planStatus, userId) === 'failed') {
        return codes.length > 0;
    }
    return codes.some(code =>
        isUserPlanSet(readyPlanValue(plansByDay, userId, code)),
    );
};

/** Плитка «Планов» страницы сотрудника: показатель и его ячейка. */
export interface UserPlanTile {
    indicator: EnabledPlanIndicator;
    cell: PlanAchievementCell;
}

/**
 * Есть ли плитка у ячейки. Планы по дням включены — план больше нуля
 * (isUserPlanSet): плитка с готовым планом 0 висела бы «—» со скелетоном,
 * ведь факты под неё не заявляются. Готовые планы не загрузились
 * (planGap failed) — плитка тоже есть: «планы не загрузились», а не
 * молча пропавшая секция. Выключены — как на проде: план задан (цель
 * больше нуля), даже если за период он округлился до 0.
 */
const hasUserPlanTile = (cell: PlanAchievementCell, byDay: boolean): boolean =>
    byDay
        ? isUserPlanSet(cell.plan) || cell.planGap === 'failed'
        : cell.plan !== null;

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
        return cell && hasUserPlanTile(cell, byDay)
            ? [{ indicator, cell }]
            : [];
    });
};
