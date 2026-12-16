import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { READY_PLANS_ENSURE_DELAY_MS } from '../../lib/plans-by-day.consts';
import {
    readyPlansEnsureDelay,
    scheduleReadyPlansEnsure,
    type ReadyPlansPeriod,
    type ReadyPlansReportState,
} from '../../lib/ready-plans-ensure.util';
import { readyPlanGap } from '../../lib/ready-plans.util';
import { plansActions, plansReducer } from '../plans-slice';
import {
    selectCanEnsureReadyPlans,
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
    selectUnknownReadyPlansKey,
} from '../plans.selectors';
import {
    ensureReadyPlans,
    receiveReportPlans,
    resetReadyPlansRequests,
} from '../ready-plans.thunks';

/*
 * Дозапрос готовых планов так, как его ведёт useEnsureReadyPlans: пауза по
 * периоду отчёта (readyPlansEnsureDelay) и повтор, когда сотрудники снова
 * стали неизвестны (selectUnknownReadyPlansKey). Неизвестный план — это
 * «загружаем»; «не задан» — только когда планы сотрудника пришли без
 * значения.
 */

const { period } = vi.hoisted(() => ({
    period: {
        calls: [] as number[][],
        /** Кого бэк в ответе не вернёт. */
        omit: [] as number[],
    },
}));

vi.mock('../../lib/api/plans-by-day-helper', () => ({
    PlansByDayHelper: class {
        period(
            _scope: { domain: string; requesterUserId: string },
            userIds: readonly number[],
            from: string,
            to: string,
        ) {
            period.calls.push([...userIds]);
            return Promise.resolve({
                enabled: true,
                plans: {
                    from,
                    to,
                    users: userIds
                        .filter(userId => !period.omit.includes(userId))
                        .map(userId => ({
                            userId,
                            values: [{ code: 'calls_done', plan: userId }],
                        })),
                },
            });
        }
    },
}));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const makeStore = (withSession = true): TestStore => {
    const store = configureStore({
        reducer: combineReducers({ app: appReducer, plans: plansReducer }),
    });
    if (withSession) {
        store.dispatch(
            appActions.setAppData({
                domain: 'april-garant.bitrix24.ru',
                user: { ID: 1 } as unknown as BXUser,
            }),
        );
    }
    store.dispatch(
        plansActions.ready({
            catalog: [],
            config: { version: 1, indicators: [] },
            targetsByUser: {},
            byDay: true,
        }),
    );
    return store as unknown as TestStore;
};

const MONTH: ReadyPlansPeriod = { from: '2026-12-01', to: '2026-12-31' };
const DAY: ReadyPlansPeriod = { from: '2026-12-16', to: '2026-12-16' };
const USERS = [7, 8];

/**
 * Один проход эффекта useEnsureReadyPlans: пауза по отчёту, затем
 * дозапрос. pending() — ответ дозапроса, когда тот ушёл (иначе ничего).
 */
const runEnsure = (
    store: TestStore,
    target: ReadyPlansPeriod,
    report: ReadyPlansReportState,
): { pending: () => unknown } => {
    let pending: unknown;
    if (selectCanEnsureReadyPlans(store.getState())) {
        scheduleReadyPlansEnsure(readyPlansEnsureDelay(target, report), () => {
            pending = store.dispatch(
                ensureReadyPlans(USERS, target.from, target.to),
            );
        });
    }
    return { pending: () => pending };
};

const gapOf = (store: TestStore, target: ReadyPlansPeriod, userId: number) =>
    readyPlanGap(
        selectPlansByDayFor(store.getState(), target.from, target.to),
        selectReadyPlansStatusFor(store.getState(), target.from, target.to),
        userId,
    );

const unknownOf = (store: TestStore, target: ReadyPlansPeriod) =>
    selectUnknownReadyPlansKey(store.getState(), USERS, target.from, target.to);

beforeEach(() => {
    period.calls.length = 0;
    period.omit = [];
    resetReadyPlansRequests();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('дайджест: период не совпадает с отчётом', () => {
    it('отчёт месяца считается — план дня спрашивается сразу; до ответа «загружаем»', async () => {
        const store = makeStore();
        // Ещё ничего не спросили — план неизвестен, а не «не задан»
        expect(gapOf(store, DAY, 7)).toBe('loading');
        const run = runEnsure(store, DAY, { ...MONTH, isLoading: true });
        expect(period.calls).toEqual([USERS]);
        expect(gapOf(store, DAY, 7)).toBe('loading');
        await run.pending();
        expect(gapOf(store, DAY, 7)).toBeUndefined();
        expect(
            selectPlansByDayFor(store.getState(), DAY.from, DAY.to),
        ).toEqual({ 7: { calls_done: 7 }, 8: { calls_done: 8 } });
    });
});

describe('страница отчёта: тот же период, что у отчёта', () => {
    it('пока отчёт считается — ждём его; посчитан — спрашиваем после паузы', async () => {
        vi.useFakeTimers();
        const store = makeStore();
        runEnsure(store, MONTH, { ...MONTH, isLoading: true });
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS * 10);
        expect(period.calls).toEqual([]);
        // Пока ждём — «загружаем», а не «не задан»
        expect(gapOf(store, MONTH, 8)).toBe('loading');

        const run = runEnsure(store, MONTH, { ...MONTH, isLoading: false });
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS - 1);
        expect(period.calls).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(period.calls).toEqual([USERS]);
        await run.pending();
        expect(gapOf(store, MONTH, 8)).toBeUndefined();
    });

    it('отчёт сам принёс планы своего периода — дозапроса нет', async () => {
        vi.useFakeTimers();
        const store = makeStore();
        store.dispatch(
            receiveReportPlans({
                plans: {
                    ...MONTH,
                    users: USERS.map(userId => ({ userId, values: [] })),
                },
            }),
        );
        const run = runEnsure(store, MONTH, { ...MONTH, isLoading: false });
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS);
        await run.pending();
        expect(period.calls).toEqual([]);
        // Пришли без значения — это «не задан», причины нет
        expect(gapOf(store, MONTH, 7)).toBeUndefined();
    });
});

describe('неизвестный план не остаётся «загружаем» навсегда', () => {
    it('бэк не вернул сотрудника — он пришёл без плана («не задан»)', async () => {
        const store = makeStore();
        period.omit = [8];
        await runEnsure(store, DAY, { ...MONTH, isLoading: false }).pending();
        expect(
            selectPlansByDayFor(store.getState(), DAY.from, DAY.to),
        ).toEqual({ 7: { calls_done: 7 }, 8: {} });
        expect(gapOf(store, DAY, 8)).toBeUndefined();
        expect(unknownOf(store, DAY)).toBe('');
    });

    it('правка норм сбросила планы — сотрудники снова неизвестны, дозапрос повторяется', async () => {
        const store = makeStore();
        await runEnsure(store, DAY, { ...MONTH, isLoading: false }).pending();
        expect(unknownOf(store, DAY)).toBe('');
        store.dispatch(plansActions.readyPlansCleared());
        // Набор неизвестных сменился — эффект хука запустится снова
        expect(unknownOf(store, DAY)).toBe('7,8');
        expect(gapOf(store, DAY, 7)).toBe('loading');
        await runEnsure(store, DAY, { ...MONTH, isLoading: false }).pending();
        expect(period.calls).toEqual([USERS, USERS]);
        expect(unknownOf(store, DAY)).toBe('');
    });

    it('дозапрос ушёл — сотрудники больше не «неизвестны» (статус loading)', async () => {
        const store = makeStore();
        const run = runEnsure(store, DAY, { ...MONTH, isLoading: false });
        expect(unknownOf(store, DAY)).toBe('');
        expect(gapOf(store, DAY, 7)).toBe('loading');
        await run.pending();
    });

    it('нет сессии — дозапрос не теряется: ждём, пока она появится', async () => {
        const store = makeStore(false);
        expect(selectCanEnsureReadyPlans(store.getState())).toBe(false);
        runEnsure(store, DAY, { ...MONTH, isLoading: false });
        expect(period.calls).toEqual([]);
        store.dispatch(
            appActions.setAppData({
                domain: 'april-garant.bitrix24.ru',
                user: { ID: 1 } as unknown as BXUser,
            }),
        );
        expect(selectCanEnsureReadyPlans(store.getState())).toBe(true);
        await runEnsure(store, DAY, { ...MONTH, isLoading: false }).pending();
        expect(period.calls).toEqual([USERS]);
    });
});
