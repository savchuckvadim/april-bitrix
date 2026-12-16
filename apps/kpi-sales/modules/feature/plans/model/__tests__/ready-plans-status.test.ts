import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import {
    READY_PLANS_CACHE_LIMIT,
    READY_PLANS_RETRY_COOLDOWN_MS,
} from '../../lib/plans-by-day.consts';
import { hasReadyUserPlans } from '../../lib/user-plan-tiles.util';
import { plansActions, plansReducer } from '../plans-slice';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
} from '../plans.selectors';
import {
    ensureReadyPlans,
    resetReadyPlansRequests,
} from '../ready-plans.thunks';

/*
 * Статус дозапроса готовых планов (ручка period) по ключу периода: идёт —
 * loading, упал — failed (ячейки пишут «планы не загрузились», а не «план
 * не задан»), пришёл — снят. Упавших перезапрашиваем при следующем
 * обращении, но не чаще раза в READY_PLANS_RETRY_COOLDOWN_MS — по отметке
 * попытки в сторе, а не по жизни компонента; на повторе статус остаётся
 * failed, чтобы показ не мигал.
 */

const { period, clock } = vi.hoisted(() => ({
    period: {
        fail: false,
        calls: [] as number[][],
        /** Ответ, который тест отдаёт сам (проверка «идёт»). */
        hold: null as Promise<void> | null,
    },
    /** Текущее время для Date.now (окно повтора). */
    clock: { now: 0 },
}));

vi.mock('../../lib/api/plans-by-day-helper', () => ({
    PlansByDayHelper: class {
        async period(
            _scope: { domain: string; requesterUserId: string },
            userIds: readonly number[],
            from: string,
            to: string,
        ) {
            period.calls.push([...userIds]);
            if (period.hold) await period.hold;
            if (period.fail) throw new Error('Network Error');
            return {
                enabled: true,
                plans: {
                    from,
                    to,
                    users: userIds.map(userId => ({
                        userId,
                        values: [{ code: 'calls_done', plan: userId }],
                    })),
                },
            };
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

const statusOf = (store: TestStore) =>
    selectReadyPlansStatusFor(store.getState(), PERIOD.from, PERIOD.to);

const plansOf = (store: TestStore) =>
    selectPlansByDayFor(store.getState(), PERIOD.from, PERIOD.to);

const ensure = (store: TestStore, userIds: number[]) =>
    store.dispatch(ensureReadyPlans(userIds, PERIOD.from, PERIOD.to));

/** Ответ ручки, который тест отпускает сам. */
const holdPeriod = (): (() => void) => {
    let release: () => void = () => undefined;
    period.hold = new Promise<void>(resolve => {
        release = resolve;
    });
    return release;
};

beforeEach(() => {
    period.fail = false;
    period.calls.length = 0;
    period.hold = null;
    clock.now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => clock.now);
    resetReadyPlansRequests();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('ensureReadyPlans — статус дозапроса', () => {
    it('идёт — loading; пришёл — статус снят, планы в сторе', async () => {
        const store = makeStore();
        const release = holdPeriod();
        const pending = ensure(store, [1, 2]);
        expect(statusOf(store)).toEqual({ 1: 'loading', 2: 'loading' });
        release();
        await pending;
        expect(statusOf(store)).toEqual({});
        expect(plansOf(store)).toEqual({
            1: { calls_done: 1 },
            2: { calls_done: 2 },
        });
    });

    it('упал — failed по запрошенным сотрудникам, планов нет', async () => {
        const store = makeStore();
        period.fail = true;
        await ensure(store, [1, 2]);
        expect(statusOf(store)).toEqual({ 1: 'failed', 2: 'failed' });
        expect(plansOf(store)).toEqual({});
    });

    it('выключены — статуса нет (undefined), как и планов', () => {
        const store = makeStore();
        store.dispatch(
            plansActions.ready({
                catalog: [],
                config: { version: 1, indicators: [] },
                targetsByUser: {},
                byDay: false,
            }),
        );
        expect(statusOf(store)).toBeUndefined();
    });

    it('уже идущий дозапрос сотрудника другой набор не дублирует', async () => {
        const store = makeStore();
        const release = holdPeriod();
        const first = ensure(store, [1, 2]);
        const second = ensure(store, [2]);
        release();
        await Promise.all([first, second]);
        expect(period.calls).toEqual([[1, 2]]);
    });
});

describe('ensureReadyPlans — повтор упавших', () => {
    it('в окне повтора упавших не трогаем, новых сотрудников спрашиваем', async () => {
        const store = makeStore();
        period.fail = true;
        await ensure(store, [1]);
        period.fail = false;
        clock.now += READY_PLANS_RETRY_COOLDOWN_MS - 1;
        await ensure(store, [1]);
        expect(period.calls).toEqual([[1]]);
        await ensure(store, [1, 2]);
        expect(period.calls).toEqual([[1], [2]]);
        expect(statusOf(store)).toEqual({ 1: 'failed' });
    });

    it('окно прошло — перезапрос; пока он идёт, статус остаётся failed', async () => {
        const store = makeStore();
        period.fail = true;
        await ensure(store, [1]);
        period.fail = false;
        clock.now += READY_PLANS_RETRY_COOLDOWN_MS;
        const release = holdPeriod();
        const pending = ensure(store, [1]);
        // Не «загружаем»: показ «не загрузились» не мигает на повторе
        expect(statusOf(store)).toEqual({ 1: 'failed' });
        release();
        await pending;
        expect(period.calls).toEqual([[1], [1]]);
        expect(statusOf(store)).toEqual({});
        expect(plansOf(store)).toEqual({ 1: { calls_done: 1 } });
    });
});

describe('страница сотрудника: секция «Планы» при сбое ручки period', () => {
    const USER = 1;
    const CODES = ['calls_done'];

    /** Гейт секции (useHasUserPlans) по текущему стору. */
    const sectionShown = (store: TestStore): boolean => {
        const plansByDay = plansOf(store);
        return (
            plansByDay !== undefined &&
            hasReadyUserPlans(plansByDay, statusOf(store), USER, CODES)
        );
    };

    it('секцию раз за разом монтируют заново — запросов не больше одного на окно повтора, секция не пропадает', async () => {
        const store = makeStore();
        period.fail = true;
        // Страница открылась: гейт секции спросил планы — ручка упала
        await ensure(store, [USER]);
        expect(sectionShown(store)).toBe(true);

        const STEP_MS = 1_000;
        const MOUNTS = 50;
        const shown: boolean[] = [];
        for (let mount = 0; mount < MOUNTS; mount += 1) {
            clock.now += STEP_MS;
            // Новый экземпляр секции: её хук на монтировании спрашивает
            // планы, как делал useEnsureReadyPlans с пропуском в useState
            const pending = ensure(store, [USER]);
            shown.push(sectionShown(store));
            await pending;
            shown.push(sectionShown(store));
        }

        const elapsed = MOUNTS * STEP_MS;
        expect(shown.every(Boolean)).toBe(true);
        expect(period.calls).toHaveLength(
            1 + Math.floor(elapsed / READY_PLANS_RETRY_COOLDOWN_MS),
        );
        expect(statusOf(store)).toEqual({ [USER]: 'failed' });
    });

    it('ручка ожила — после окна повтора планы приходят, причина снята', async () => {
        const store = makeStore();
        period.fail = true;
        await ensure(store, [USER]);
        period.fail = false;
        await ensure(store, [USER]);
        expect(period.calls).toHaveLength(1);
        clock.now += READY_PLANS_RETRY_COOLDOWN_MS;
        await ensure(store, [USER]);
        expect(period.calls).toHaveLength(2);
        expect(statusOf(store)).toEqual({});
        expect(sectionShown(store)).toBe(true);
    });
});

describe('статусы в сторе', () => {
    it('правка норм сбрасывает планы, статусы и отметки попыток', async () => {
        const store = makeStore();
        period.fail = true;
        await ensure(store, [1]);
        store.dispatch(plansActions.readyPlansCleared());
        expect(store.getState().plans.readyPlansStatus).toEqual({});
        expect(store.getState().plans.readyPlansTriedAt).toEqual({});
        // После сброса упавший спрашивается сразу, без окна повтора
        await ensure(store, [1]);
        expect(period.calls).toEqual([[1], [1]]);
    });

    it('вытесненный период теряет и статусы, и отметки попыток', () => {
        const store = makeStore();
        const evicted = { from: '2026-12-01', to: '2026-12-01' };
        store.dispatch(
            plansActions.readyPlansRequested({
                ...evicted,
                userIds: [9],
                at: clock.now,
            }),
        );
        store.dispatch(
            plansActions.readyPlansStatusChanged({
                ...evicted,
                userIds: [9],
                status: 'failed',
            }),
        );
        for (let day = 1; day <= READY_PLANS_CACHE_LIMIT + 1; day += 1) {
            const date = `2026-12-${String(day).padStart(2, '0')}`;
            store.dispatch(
                plansActions.readyPlansReceived({
                    from: date,
                    to: date,
                    users: [{ userId: 1, values: [] }],
                }),
            );
        }
        const { readyPlansStatus, readyPlansTriedAt } =
            store.getState().plans;
        expect(readyPlansStatus['2026-12-01|2026-12-01']).toBeUndefined();
        expect(readyPlansTriedAt['2026-12-01|2026-12-01']).toBeUndefined();
    });

    it('статус снимается по сотрудникам; пусто — ключа нет', () => {
        const store = makeStore();
        const change = (userIds: number[], status: 'failed' | null) =>
            store.dispatch(
                plansActions.readyPlansStatusChanged({
                    ...PERIOD,
                    userIds,
                    status,
                }),
            );
        change([1, 2], 'failed');
        change([1], null);
        expect(statusOf(store)).toEqual({ 2: 'failed' });
        change([2], null);
        expect(store.getState().plans.readyPlansStatus).toEqual({});
    });
});
