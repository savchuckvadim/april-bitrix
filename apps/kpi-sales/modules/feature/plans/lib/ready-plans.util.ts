import type {
    PlanPeriodPlans,
    ReadyPlansByUser,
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

/** Показатель, нужный для плана ячейки. */
export interface PlanCellIndicator {
    code: string;
    periodType: PlanPeriodType;
}

/**
 * План ячейки «сотрудник × показатель» за период. Планы по дням включены
 * (передан plansByDay, даже пустой) — готовое число бэка; выключены —
 * прежний пересчёт цели из полей пользователя (не задана или ≤ 0 — нет
 * плана).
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
