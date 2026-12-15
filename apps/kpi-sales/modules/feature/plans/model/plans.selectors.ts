import type { RootState } from '@/modules/app/model/store';
import type { ReadyPlansByUser } from './plans-by-day.types';
import { readyPlansKey } from '../lib/ready-plans.util';

const NO_READY_PLANS: ReadyPlansByUser = {};

/**
 * Готовые планы периода, когда на портале планы по дням: сотрудник → код
 * → план (ещё не пришли — пусто, план «не задан»). Выключены — undefined:
 * потребители считают план по-старому из целей.
 */
export const selectPlansByDayFor = (
    state: RootState,
    from: string,
    to: string,
): ReadyPlansByUser | undefined =>
    state.plans.byDay
        ? (state.plans.readyPlans[readyPlansKey(from, to)] ?? NO_READY_PLANS)
        : undefined;
