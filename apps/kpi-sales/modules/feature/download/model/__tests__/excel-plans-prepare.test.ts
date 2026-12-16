import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import departmentReducer from '@/modules/entities/department/model/department-slice';
import reportReducer from '@/modules/entities/report/model/report-slice';
import { airtimeReducer } from '@/modules/entities/airtime/model/airtime-slice';
import { financeReducer } from '@/modules/entities/finance/model/finance-slice';
import type {
    PlanIndicatorConfig,
    PlanIndicatorMeta,
} from '@/modules/feature/plans/model';
import type { PlanPeriodResponse } from '@/modules/feature/plans/model/plans-by-day.types';
import {
    plansActions,
    plansReducer,
} from '@/modules/feature/plans/model/plans-slice';
import {
    ensureReadyPlans,
    resetReadyPlansRequests,
} from '@/modules/feature/plans/model/ready-plans.thunks';
import { EXCEL_READY_PLANS_WAIT_MS } from '../../lib/download.consts';
import { DOWNLOAD_TEXTS } from '../../lib/download.texts';
import type { ExcelPlansContext } from '../excel-plans';
import { prepareExcelPlans } from '../excel-plans.thunk';

/*
 * Планы для Excel при планах по дням: перед сборкой файла выгрузка ждёт
 * готовые планы выгружаемых сотрудников (не дольше
 * EXCEL_READY_PLANS_WAIT_MS). Пришли за это время — планы в файле; нет
 * (ручка упала, не успела) — файл без планов и уведомление. Выключены —
 * всё как раньше: не ждём, план из целей.
 */

interface PeriodCall {
    userIds: number[];
    respond: () => void;
    fail: () => void;
}

const { period } = vi.hoisted(() => ({
    period: { calls: [] as PeriodCall[] },
}));

vi.mock('@/modules/feature/plans/lib/api/plans-by-day-helper', () => ({
    PlansByDayHelper: class {
        period(
            _scope: { domain: string; requesterUserId: string },
            userIds: readonly number[],
            from: string,
            to: string,
        ): Promise<PlanPeriodResponse> {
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
                                            plan: 100 + userId,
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

const CATALOG: PlanIndicatorMeta[] = [
    {
        code: 'calls_done',
        unit: 'count',
        factSource: 'kpi',
        factKey: 'call_done',
        defaultName: 'Звонки',
    },
];

const CONFIG: PlanIndicatorConfig[] = [
    {
        code: 'calls_done',
        enabled: true,
        customName: null,
        periodType: 'month',
    },
];

/** Руководитель с доступом к планам всех; цель в полях — только у 7. */
const makeStore = (byDay: boolean): TestStore => {
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            department: departmentReducer,
            report: reportReducer,
            plans: plansReducer,
            airtime: airtimeReducer,
            finance: financeReducer,
        }),
    });
    store.dispatch(
        appActions.setAppData({
            domain: 'april-garant.bitrix24.ru',
            user: { ID: 1 } as unknown as BXUser,
        }),
    );
    store.dispatch(appActions.setRealSuperUser(true));
    store.dispatch(
        plansActions.ready({
            catalog: CATALOG,
            config: { version: 1, indicators: CONFIG },
            targetsByUser: { 7: { calls_done: 10 } },
            byDay,
        }),
    );
    return store as unknown as TestStore;
};

const USERS = [7, 8];

const prepare = (store: TestStore) =>
    store.dispatch(prepareExcelPlans([], [], USERS));

const planValues = (context: ExcelPlansContext) =>
    context.rows.map(row => row.cells.map(cell => cell.plan));

const callAt = (index: number): PeriodCall => {
    const call = period.calls[index];
    if (!call) throw new Error(`Запроса №${index} не было`);
    return call;
};

beforeEach(() => {
    period.calls.length = 0;
    resetReadyPlansRequests();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('Excel: планы по дням включены', () => {
    it('планов в файле не будет (колонки выключены, блок скрыт) — не ждём и не предупреждаем', async () => {
        const store = makeStore(true);
        const { context, notice } = await store.dispatch(
            prepareExcelPlans([], [], USERS, false),
        );
        expect(period.calls).toHaveLength(0);
        expect(notice).toBeNull();
        expect(context.plansUnknown).toBe(true);
    });

    it('планы пришли во время ожидания — в файле есть, уведомления нет', async () => {
        const store = makeStore(true);
        const pending = prepare(store);
        // Экран их ещё не спрашивал — выгрузка спросила сама
        expect(period.calls.map(call => call.userIds)).toEqual([USERS]);
        callAt(0).respond();
        const { context, notice } = await pending;
        expect(context.plansUnknown).toBe(false);
        expect(planValues(context)).toEqual([[107], [108]]);
        expect(notice).toBeNull();
    });

    it('дозапрос экрана уже идёт — выгрузка ждёт его, а не уходит без планов', async () => {
        const store = makeStore(true);
        const { from, to } = store.getState().report.date;
        const screen = store.dispatch(ensureReadyPlans(USERS, from, to));
        const pending = prepare(store);
        expect(period.calls).toHaveLength(1);
        callAt(0).respond();
        const [{ context, notice }] = await Promise.all([pending, screen]);
        expect(context.plansUnknown).toBe(false);
        expect(planValues(context)).toEqual([[107], [108]]);
        expect(notice).toBeNull();
    });

    it('не пришли за время ожидания — без планов и уведомление', async () => {
        vi.useFakeTimers();
        const store = makeStore(true);
        let done = false;
        const pending = prepare(store).then(result => {
            done = true;
            return result;
        });
        await vi.advanceTimersByTimeAsync(EXCEL_READY_PLANS_WAIT_MS - 1);
        expect(done).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        const { context, notice } = await pending;
        expect(context.plansUnknown).toBe(true);
        expect(notice).toBe(DOWNLOAD_TEXTS.plansNotLoaded);
    });

    it('ручка упала — без планов и уведомление', async () => {
        const store = makeStore(true);
        const pending = prepare(store);
        callAt(0).fail();
        const { context, notice } = await pending;
        expect(context.plansUnknown).toBe(true);
        expect(notice).toBe(DOWNLOAD_TEXTS.plansNotLoaded);
    });
});

describe('Excel: планы по дням выключены', () => {
    it('не ждём и не спрашиваем: план из целей, уведомления нет', async () => {
        const store = makeStore(false);
        const { context, notice } = await prepare(store);
        expect(period.calls).toEqual([]);
        expect(context.plansUnknown).toBe(false);
        const [own, other] = context.rows;
        expect(own?.cells[0]?.plan).not.toBeNull();
        expect(other?.cells[0]?.plan).toBeNull();
        expect(
            context.rows.every(row =>
                row.cells.every(cell => cell.planGap === undefined),
            ),
        ).toBe(true);
        expect(notice).toBeNull();
    });
});
