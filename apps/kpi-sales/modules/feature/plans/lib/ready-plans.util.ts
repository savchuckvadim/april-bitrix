import type {
    PlanPeriodPlans,
    ReadyPlansByUser,
    ReadyPlansStatus,
    ReadyPlansStatusByUser,
} from '../model/plans-by-day.types';
import type { PlanPeriodType } from '../model';
import { planForRange } from './plan-period.util';

/**
 * Готовые планы периода (планы по дням): бэк считает план сам и отдаёт
 * числа — в поле `plans` ответа KPI-отчёта и ручкой `plans/period`. Фронт
 * их только показывает (округляя до сотых); прежний пересчёт цели из полей
 * пользователя (plan-period.util) — только при выключенных планах по дням.
 */

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Ключ периода готовых планов в сторе. */
export const readyPlansKey = (from: string, to: string): string =>
    `${from}|${to}`;

const toValue = (
    raw: unknown,
): { code: string; plan: number | null } | null => {
    if (!isRecord(raw) || typeof raw.code !== 'string') return null;
    const plan =
        typeof raw.plan === 'number' && Number.isFinite(raw.plan)
            ? raw.plan
            : null;
    return { code: raw.code, plan };
};

const toUser = (raw: unknown): PlanPeriodPlans['users'][number] | null => {
    if (!isRecord(raw) || typeof raw.userId !== 'number') return null;
    const values = Array.isArray(raw.values)
        ? raw.values.flatMap(item => {
              const value = toValue(item);
              return value ? [value] : [];
          })
        : [];
    return { userId: raw.userId, values };
};

/** Планы периода из сырого объекта; не планы — null. */
export const parsePlanPeriod = (raw: unknown): PlanPeriodPlans | null => {
    if (!isRecord(raw)) return null;
    if (typeof raw.from !== 'string' || typeof raw.to !== 'string') return null;
    if (!Array.isArray(raw.users)) return null;
    return {
        from: raw.from,
        to: raw.to,
        users: raw.users.flatMap(item => {
            const user = toUser(item);
            return user ? [user] : [];
        }),
    };
};

/**
 * Поле `plans` ответа отчёта или WS-события «готово». Нет поля — планы по
 * дням выключены (или не посчитались): null.
 */
export const pickReadyPlans = (payload: unknown): PlanPeriodPlans | null =>
    isRecord(payload) ? parsePlanPeriod(payload.plans) : null;

/** Планы периода → сотрудник → код показателя → план. */
export const readyPlansByUser = (
    plans: PlanPeriodPlans,
): Record<number, Record<string, number | null>> =>
    Object.fromEntries(
        plans.users.map(user => [
            user.userId,
            Object.fromEntries(user.values.map(item => [item.code, item.plan])),
        ]),
    );

/** Готовый план сотрудника по показателю (до сотых); не задан — null. */
export const readyPlanValue = (
    plans: ReadyPlansByUser,
    userId: number,
    code: string,
): number | null => {
    const value = plans[userId]?.[code];
    return value === undefined || value === null ? null : round2(value);
};

/**
 * Почему готового плана сотрудника нет: дозапрос упал (failed) или план
 * неизвестен (loading) — дозапрос идёт или ещё не начался (пауза перед
 * ним, ожидание отчёта того же периода). Ячейка тогда пишет «планы не
 * загрузились» / «загружаем», а не «план не задан»: «не задан» — только
 * когда планы сотрудника пришли, а значения нет. План пришёл или планы по
 * дням выключены — undefined.
 */
export const readyPlanGap = (
    plansByDay: ReadyPlansByUser | undefined,
    status: ReadyPlansStatusByUser | undefined,
    userId: number,
): ReadyPlansStatus | undefined =>
    plansByDay && plansByDay[userId] === undefined
        ? (status?.[userId] ?? 'loading')
        : undefined;

/**
 * Причина, по которой нет суммы планов (итог, секция): хоть у одного
 * сотрудника план неизвестен — «грузится» важнее «не загрузились».
 */
export const aggregatePlanGap = (
    gaps: readonly (ReadyPlansStatus | undefined)[],
): ReadyPlansStatus | undefined => {
    if (gaps.includes('loading')) return 'loading';
    return gaps.includes('failed') ? 'failed' : undefined;
};

/**
 * Только запись одного сотрудника (рядовой видит лишь свой план); её нет
 * — пусто, а не пустая запись: иначе неизвестный план читался бы как
 * пришедший.
 */
export const ownEntry = <T>(
    byUser: Readonly<Record<number, T>>,
    userId: number,
): Readonly<Record<number, T>> => {
    const own = byUser[userId];
    return own === undefined ? {} : { [userId]: own };
};

const HIDDEN_PLAN: Readonly<Record<string, number | null>> = {};

/**
 * Готовые планы, которые видит рядовой (без PLANS_VIEW_ALL), для строк
 * сотрудников userIds: свой — как пришёл (не пришёл — неизвестен,
 * «загружаем»), чужие — пустыми записями: их план ему скрыт, а не
 * грузится — ни числа, ни причины (readyPlanGap), как «не задан».
 */
export const ownReadyPlans = (
    plansByDay: ReadyPlansByUser,
    userIds: readonly number[],
    ownId: number,
): ReadyPlansByUser => {
    const visible: Record<number, Readonly<Record<string, number | null>>> =
        {};
    userIds.forEach(userId => {
        if (userId !== ownId) visible[userId] = HIDDEN_PLAN;
    });
    const own = plansByDay[ownId];
    if (own !== undefined) visible[ownId] = own;
    return visible;
};

/** Показатель, нужный для плана ячейки. */
export interface PlanCellIndicator {
    code: string;
    periodType: PlanPeriodType;
}

/**
 * План ячейки «сотрудник × показатель» за период. Планы по дням включены
 * (передан plansByDay, даже пустой) — готовое число бэка (нет числа —
 * null; «не задан» это или «ещё неизвестен», решает readyPlanGap);
 * выключены — прежний пересчёт цели из полей пользователя (не задана или
 * ≤ 0 — нет плана).
 */
export const resolvePlanValue = (
    plansByDay: ReadyPlansByUser | undefined,
    userId: number,
    indicator: PlanCellIndicator,
    target: number | null,
    from: string,
    to: string,
): number | null => {
    if (plansByDay) return readyPlanValue(plansByDay, userId, indicator.code);
    return target === null || target <= 0
        ? null
        : planForRange(target, indicator.periodType, from, to);
};
