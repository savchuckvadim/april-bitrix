import { beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { READY_PLANS_CACHE_LIMIT } from '../../lib/plans-by-day.consts';
import { plansActions, plansReducer } from '../plans-slice';
import { selectPlansByDayFor } from '../plans.selectors';
import {
    ensureReadyPlans,
    receiveReportPlans,
    resetReadyPlansRequests,
} from '../ready-plans.thunks';

/*
 * Готовые планы периода в сторе: из ответа отчёта и дозапросом ручкой
 * period; при выключенных планах по дням — ни одного запроса.
 */

const { periodCalls } = vi.hoisted(() => ({
    periodCalls: [] as {
        requesterUserId: string;
        userIds: readonly number[];
        from: string;
        to: string;
    }[],
}));

vi.mock('../../lib/api/plans-by-day-helper', () => ({
    PlansByDayHelper: class {
        period(
            scope: { domain: string; requesterUserId: string },
            userIds: readonly number[],
            from: string,
            to: string,
        ) {
            periodCalls.push({
                requesterUserId: scope.requesterUserId,
                userIds,
                from,
                to,
            });
            return Promise.resolve({
                enabled: true,
                plans: {
                    from,
                    to,
                    users: userIds.map(userId => ({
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

const makeStore = (byDay: boolean): TestStore => {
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
            byDay,
        }),
    );
    return store as unknown as TestStore;
};

const PERIOD = { from: '2026-12-01', to: '2026-12-31' };

beforeEach(() => {
    periodCalls.length = 0;
    resetReadyPlansRequests();
});

describe('ответ отчёта', () => {
    it('поле plans — в стор; нет поля — ничего', () => {
        const store = makeStore(true);
        store.dispatch(receiveReportPlans({ status: 'ready', data: [] }));
        expect(store.getState().plans.readyPlans).toEqual({});
        store.dispatch(
            receiveReportPlans({
                plans: {
                    ...PERIOD,
                    users: [
                        {
                            userId: 7,
                            values: [{ code: 'calls_done', plan: 12 }],
                        },
                    ],
                },
            }),
        );
        expect(
            selectPlansByDayFor(store.getState(), PERIOD.from, PERIOD.to),
        ).toEqual({
            7: { calls_done: 12 },
        });
    });

    it('выключены — селектор отдаёт undefined (план по-старому)', () => {
        const store = makeStore(false);
        expect(
            selectPlansByDayFor(store.getState(), PERIOD.from, PERIOD.to),
        ).toBeUndefined();
    });

    it('сотрудники периода дополняются; старые периоды вытесняются сверх предела', () => {
        const store = makeStore(true);
        const received = (from: string, userId: number) =>
            plansActions.readyPlansReceived({
                from,
                to: from,
                users: [{ userId, values: [{ code: 'calls_done', plan: 1 }] }],
            });
        store.dispatch(received('2026-12-01', 1));
        store.dispatch(received('2026-12-01', 2));
        expect(
            Object.keys(
                store.getState().plans.readyPlans['2026-12-01|2026-12-01'] ??
                    {},
            ),
        ).toEqual(['1', '2']);
        for (let day = 2; day <= READY_PLANS_CACHE_LIMIT + 1; day += 1) {
            store.dispatch(
                received(`2026-12-${String(day).padStart(2, '0')}`, 1),
            );
        }
        expect(
            store.getState().plans.readyPlans['2026-12-01|2026-12-01'],
        ).toBeUndefined();
        expect(Object.keys(store.getState().plans.readyPlans)).toHaveLength(
            READY_PLANS_CACHE_LIMIT,
        );
        store.dispatch(plansActions.readyPlansCleared());
        expect(store.getState().plans.readyPlans).toEqual({});
    });
});

describe('ensureReadyPlans — дозапрос', () => {
    it('выключены — ни одного запроса', async () => {
        const store = makeStore(false);
        await store.dispatch(ensureReadyPlans([1, 2], PERIOD.from, PERIOD.to));
        expect(periodCalls).toEqual([]);
    });

    it('запрашиваются только сотрудники, которых ещё нет', async () => {
        const store = makeStore(true);
        store.dispatch(
            plansActions.readyPlansReceived({
                ...PERIOD,
                users: [{ userId: 1, values: [] }],
            }),
        );
        await store.dispatch(
            ensureReadyPlans([1, 2, 2, 3], PERIOD.from, PERIOD.to),
        );
        // кто спрашивает — реальный пользователь сессии
        expect(periodCalls).toEqual([
            { requesterUserId: '1', userIds: [2, 3], ...PERIOD },
        ]);
        expect(
            selectPlansByDayFor(store.getState(), PERIOD.from, PERIOD.to),
        ).toEqual({
            1: {},
            2: { calls_done: 2 },
            3: { calls_done: 3 },
        });
        await store.dispatch(
            ensureReadyPlans([1, 2, 3], PERIOD.from, PERIOD.to),
        );
        expect(periodCalls).toHaveLength(1);
    });

    it('такой же запрос в полёте второй раз не уходит', async () => {
        const store = makeStore(true);
        const first = store.dispatch(
            ensureReadyPlans([5], PERIOD.from, PERIOD.to),
        );
        const second = store.dispatch(
            ensureReadyPlans([5], PERIOD.from, PERIOD.to),
        );
        await Promise.all([first, second]);
        expect(periodCalls).toHaveLength(1);
    });
});
