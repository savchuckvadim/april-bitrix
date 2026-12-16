import type { AppThunk } from '@/modules/app/model/store';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { PLANS_PERIOD_MAX_USERS } from '../lib/plans-by-day.consts';
import { pickReadyPlans, readyPlansKey } from '../lib/ready-plans.util';
import { plansActions } from './plans-slice';
import { selectPlansRequesterUserId } from './plans.selectors';

const helper = new PlansByDayHelper();

/** Запросы планов периода в полёте: повторный такой же не уходит. */
const inFlight = new Set<string>();

/** Для тестов: забыть запросы в полёте. */
export const resetReadyPlansRequests = (): void => inFlight.clear();

/**
 * Ответ KPI-отчёта или WS-событие «готово»: поле `plans` (готовые планы
 * периода при планах по дням) — в стор. Нет поля — ничего.
 */
export const receiveReportPlans =
    (payload: unknown): AppThunk =>
    dispatch => {
        const plans = pickReadyPlans(payload);
        if (plans) dispatch(plansActions.readyPlansReceived(plans));
    };

/**
 * Дозапросить готовые планы периода для сотрудников, которых ещё нет в
 * сторе (дайджест — план на день, отчёт сотрудника, после правки норм).
 * Только при планах по дням; на публичной странице и при выключенных —
 * ни одного запроса.
 */
export const ensureReadyPlans =
    (userIds: readonly number[], from: string, to: string): AppThunk =>
    async (dispatch, getState) => {
        const state = getState();
        const { domain, isPublic } = state.app;
        const requesterUserId = selectPlansRequesterUserId(state);
        if (!state.plans.byDay || !domain || isPublic || !from || !to) return;
        if (!requesterUserId) return;
        const known = state.plans.readyPlans[readyPlansKey(from, to)] ?? {};
        const missing = [...new Set(userIds)]
            .filter(id => id > 0 && known[id] === undefined)
            .slice(0, PLANS_PERIOD_MAX_USERS);
        if (!missing.length) return;
        const requestKey = `${readyPlansKey(from, to)}:${missing.join(',')}`;
        if (inFlight.has(requestKey)) return;
        inFlight.add(requestKey);
        try {
            const response = await helper.period(
                { domain, requesterUserId },
                missing,
                from,
                to,
            );
            if (response.enabled && response.plans) {
                dispatch(plansActions.readyPlansReceived(response.plans));
            }
        } catch {
            // План не пришёл — ячейки останутся без плана; следующий
            // показ попробует снова.
        } finally {
            inFlight.delete(requestKey);
        }
    };
