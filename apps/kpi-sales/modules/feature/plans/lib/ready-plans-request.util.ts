import type {
    PlanPeriodPlans,
    ReadyPlansByUser,
    ReadyPlansStatusByUser,
} from '../model/plans-by-day.types';
import {
    PLANS_PERIOD_MAX_USERS,
    READY_PLANS_RETRY_COOLDOWN_MS,
} from './plans-by-day.consts';

/** Что уже известно о готовых планах периода (из стора). */
export interface ReadyPlansRequestState {
    /** Пришедшие планы: сотрудник → код → план. */
    known: ReadyPlansByUser;
    /** Дозапросы: сотрудник → идёт или упал. */
    status: ReadyPlansStatusByUser;
    /** Последняя попытка дозапроса: сотрудник → время (мс). */
    triedAt: Readonly<Record<number, number>>;
}

/**
 * Спрашивать ли готовые планы сотрудника. План уже пришёл или его
 * дозапрос идёт — нет. Упал — только если с последней попытки прошло
 * READY_PLANS_RETRY_COOLDOWN_MS: сколько бы раз ни монтировалась секция,
 * ручка не дёргается чаще. Отметки попытки нет — можно.
 */
export const shouldRequestReadyPlan = (
    userId: number,
    { known, status, triedAt }: ReadyPlansRequestState,
    now: number,
): boolean => {
    if (userId <= 0 || known[userId] !== undefined) return false;
    const current = status[userId];
    if (current === 'loading') return false;
    if (current !== 'failed') return true;
    const last = triedAt[userId];
    return last === undefined || now - last >= READY_PLANS_RETRY_COOLDOWN_MS;
};

/**
 * Сотрудники, чьи готовые планы надо дозапросить (без повторов, в пределе
 * PLANS_PERIOD_MAX_USERS) — по правилу shouldRequestReadyPlan.
 */
export const readyPlansToRequest = (
    userIds: readonly number[],
    state: ReadyPlansRequestState,
    now: number,
): number[] =>
    [...new Set(userIds)]
        .filter(userId => shouldRequestReadyPlan(userId, state, now))
        .slice(0, PLANS_PERIOD_MAX_USERS);

/**
 * Сотрудники, о чьих готовых планах ничего не известно: ни записи, ни
 * статуса дозапроса — их план «загружаем» (readyPlanGap), и спросить его
 * надо. Набор меняется, когда планы сбросили (правка норм), период вытеснен
 * из стора или сотрудники не влезли в один запрос (PLANS_PERIOD_MAX_USERS)
 * — по нему useEnsureReadyPlans спрашивает снова.
 */
export const unknownReadyPlanIds = (
    userIds: readonly number[],
    { known, status }: Pick<ReadyPlansRequestState, 'known' | 'status'>,
): number[] =>
    userIds.filter(
        userId =>
            userId > 0 &&
            known[userId] === undefined &&
            status[userId] === undefined,
    );

/**
 * Ответ ручки period по запрошенным сотрудникам userIds — под ключом
 * запроса (from, to). Кого в ответе нет (бэк его не вернул, планы по дням
 * на бэке выключены — plans null) — пришёл без планов: «план не задан», а
 * не вечное «загружаем» у сотрудника, которого больше никто не спросит.
 */
export const completeReadyPlans = (
    plans: PlanPeriodPlans | null,
    from: string,
    to: string,
    userIds: readonly number[],
): PlanPeriodPlans => {
    const users = plans?.users ?? [];
    const returned = new Set(users.map(user => user.userId));
    return {
        from,
        to,
        users: [
            ...users,
            ...userIds
                .filter(userId => !returned.has(userId))
                .map(userId => ({ userId, values: [] })),
        ],
    };
};
