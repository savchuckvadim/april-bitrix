import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { PlanPeriodResponse } from '../plans-by-day.types';
import { plansActions, plansReducer } from '../plans-slice';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
    selectUnknownReadyPlansKey,
} from '../plans.selectors';
import {
    ensureReadyPlans,
    resetReadyPlansRequests,
    waitReadyPlans,
} from '../ready-plans.thunks';

/*
 * Дозапросы готовых планов в полёте. Правка норм (readyPlansCleared) во
 * время запроса: ответ, посчитанный по старым нормам, отбрасывается, а
 * запрос по тому же набору сотрудников уходит сразу — старый его не
 * блокирует. Выгрузка Excel (waitReadyPlans) ждёт идущие дозапросы своих
 * сотрудников, но не дольше предела.
 */

interface PeriodCall {
    userIds: number[];
    /** Ответ ручки: планы по нормам на момент запроса. */
    respond: () => void;
    fail: () => void;
}

const { period } = vi.hoisted(() => ({
    period: {
        calls: [] as PeriodCall[],
        /** Версия норм на бэке: план = версия × 100 + id сотрудника. */
        version: 1,
    },
}));

vi.mock('../../lib/api/plans-by-day-helper', () => ({
    PlansByDayHelper: class {
        period(
            _scope: { domain: string; requesterUserId: string },
            userIds: readonly number[],
            from: string,
            to: string,
        ): Promise<PlanPeriodResponse> {
            const version = period.version;
            return new Promise<PlanPeriodResponse>((resolve, reject) => {
                period.calls.push({
                    userIds: [...userIds],
                    respond: () =>
                        resolve({
                            enabled: true,
                            plans: {
                                from,
                                to,
                                users: userIds.map(userId => ({
                                    userId,
                                    values: [
                                        {
                                            code: 'calls_done',
                                            plan: version * 100 + userId,
                                        },
                                    ],
                                })),
                            },
                        }),
                    fail: () => reject(new Error('Network Error')),
                });
            });
        }
    },
}));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const makeStore = (): TestStore => {
    const store = configureStore({
        reducer: combineReducers({ app: appReducer, plans: plansReducer }),
    });
    store.dispatch(
        appActions.setAppData({
            domain: 'april-garant.bitrix24.ru',
            user: { ID: 1 } as unknown as BXUser,
        }),
    );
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

const PERIOD = { from: '2026-12-01', to: '2026-12-31' };
const USERS = [7, 8];
const WAIT_MS = 15_000;

const ensure = (store: TestStore, userIds: number[] = USERS) =>
    store.dispatch(ensureReadyPlans(userIds, PERIOD.from, PERIOD.to));

const waitPlans = (
    store: TestStore,
    userIds: number[] = USERS,
    timeoutMs = WAIT_MS,
) =>
    store.dispatch(
        waitReadyPlans(userIds, PERIOD.from, PERIOD.to, timeoutMs),
    );

const plansOf = (store: TestStore) =>
    selectPlansByDayFor(store.getState(), PERIOD.from, PERIOD.to);

const statusOf = (store: TestStore) =>
    selectReadyPlansStatusFor(store.getState(), PERIOD.from, PERIOD.to);

const unknownOf = (store: TestStore) =>
    selectUnknownReadyPlansKey(store.getState(), USERS, PERIOD.from, PERIOD.to);

/** Правка норм: на бэке новые нормы, готовые планы в сторе сброшены. */
const editNorms = (store: TestStore): void => {
    period.version += 1;
    store.dispatch(plansActions.readyPlansCleared());
};

const callAt = (index: number): PeriodCall => {
    const call = period.calls[index];
    if (!call) throw new Error(`Запроса №${index} не было`);
    return call;
};

const FRESH_PLANS = { 7: { calls_done: 207 }, 8: { calls_done: 208 } };

beforeEach(() => {
    period.calls.length = 0;
    period.version = 1;
    resetReadyPlansRequests();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('правка норм во время дозапроса', () => {
    it('старый ответ отброшен, новый запрос ушёл сразу, в стор лёг новый', async () => {
        const store = makeStore();
        const stale = ensure(store);
        editNorms(store);
        // Сотрудники снова неизвестны — хук спрашивает тот же набор
        expect(unknownOf(store)).toBe('7,8');
        const fresh = ensure(store);
        expect(period.calls.map(call => call.userIds)).toEqual([USERS, USERS]);
        expect(statusOf(store)).toEqual({ 7: 'loading', 8: 'loading' });

        // Ответ по старым нормам пришёл первым — не пишется, статус не снят
        callAt(0).respond();
        await stale;
        expect(plansOf(store)).toEqual({});
        expect(statusOf(store)).toEqual({ 7: 'loading', 8: 'loading' });

        callAt(1).respond();
        await fresh;
        expect(plansOf(store)).toEqual(FRESH_PLANS);
        expect(statusOf(store)).toEqual({});
    });

    it('старый ответ пришёл после нового — свежие планы не перетирает', async () => {
        const store = makeStore();
        const stale = ensure(store);
        editNorms(store);
        const fresh = ensure(store);
        callAt(1).respond();
        await fresh;
        callAt(0).respond();
        await stale;
        expect(plansOf(store)).toEqual(FRESH_PLANS);
        expect(statusOf(store)).toEqual({});
    });

    it('нового запроса ещё нет — старый ответ не пишется, сотрудники неизвестны и спрашиваются снова', async () => {
        const store = makeStore();
        const stale = ensure(store);
        editNorms(store);
        callAt(0).respond();
        await stale;
        expect(plansOf(store)).toEqual({});
        expect(statusOf(store)).toEqual({});
        expect(unknownOf(store)).toBe('7,8');

        const fresh = ensure(store);
        expect(period.calls).toHaveLength(2);
        callAt(1).respond();
        await fresh;
        expect(plansOf(store)).toEqual(FRESH_PLANS);
    });

    it('старый запрос упал после правки — «не загрузились» не ставится', async () => {
        const store = makeStore();
        const stale = ensure(store);
        editNorms(store);
        callAt(0).fail();
        await stale;
        expect(statusOf(store)).toEqual({});
        expect(unknownOf(store)).toBe('7,8');
    });
});

describe('waitReadyPlans — ожидание выгрузки Excel', () => {
    it('недостающих спрашивает сам и ждёт ответа', async () => {
        const store = makeStore();
        const wait = waitPlans(store);
        expect(period.calls.map(call => call.userIds)).toEqual([USERS]);
        callAt(0).respond();
        await wait;
        expect(plansOf(store)).toEqual({
            7: { calls_done: 107 },
            8: { calls_done: 108 },
        });
    });

    it('дозапрос экрана уже идёт — ждёт его, второй не шлёт', async () => {
        const store = makeStore();
        const screen = ensure(store);
        let waited = false;
        const wait = waitPlans(store).then(() => {
            waited = true;
        });
        expect(period.calls).toHaveLength(1);
        await Promise.resolve();
        expect(waited).toBe(false);
        callAt(0).respond();
        await Promise.all([screen, wait]);
        expect(waited).toBe(true);
        expect(plansOf(store)).toEqual({
            7: { calls_done: 107 },
            8: { calls_done: 108 },
        });
    });

    it('чужие дозапросы периода не ждёт', async () => {
        const store = makeStore();
        const other = ensure(store, [9]);
        const wait = waitPlans(store, [7]);
        expect(period.calls.map(call => call.userIds)).toEqual([[9], [7]]);
        callAt(1).respond();
        await wait;
        expect(plansOf(store)).toEqual({ 7: { calls_done: 107 } });
        callAt(0).respond();
        await other;
    });

    it('после правки норм устаревший запрос не ждёт', async () => {
        const store = makeStore();
        const stale = ensure(store);
        editNorms(store);
        const wait = waitPlans(store);
        expect(period.calls).toHaveLength(2);
        callAt(1).respond();
        await wait;
        expect(plansOf(store)).toEqual(FRESH_PLANS);
        callAt(0).respond();
        await stale;
        expect(plansOf(store)).toEqual(FRESH_PLANS);
    });

    it('ручка молчит — ожидание кончается по пределу, планы неизвестны', async () => {
        vi.useFakeTimers();
        const store = makeStore();
        let waited = false;
        const wait = waitPlans(store, USERS, 1_000).then(() => {
            waited = true;
        });
        await vi.advanceTimersByTimeAsync(999);
        expect(waited).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await wait;
        expect(waited).toBe(true);
        expect(statusOf(store)).toEqual({ 7: 'loading', 8: 'loading' });
    });
});
