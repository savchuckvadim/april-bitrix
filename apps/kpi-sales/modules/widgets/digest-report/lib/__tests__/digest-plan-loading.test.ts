import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import {
    summarizePresentations,
    type DigestEmployee,
    type DigestPresentation,
} from '@/modules/entities/digest';
import {
    ownReadyPlans,
    READY_PLANS_GAP_TEXT,
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
    type EnabledPlanIndicator,
} from '@/modules/feature/plans';
import { readyPlansEnsureDelay } from '@/modules/feature/plans/lib/ready-plans-ensure.util';
import {
    plansActions,
    plansReducer,
} from '@/modules/feature/plans/model/plans-slice';
import { DigestPlanCell } from '../../digest-plans/ui/DigestPlanCell';
import { DigestPlanRatingList } from '../../digest-plans/ui/DigestPlanRatingList';
import { buildPresTiles } from '../../digest-presentations/lib/presentations-tiles.util';
import {
    buildPresEmployeeRows,
    totalPresRow,
} from '../../digest-presentations/lib/presentations-view.util';
import {
    aggregateDigestPlanCells,
    buildDigestPlanRatingBoards,
    buildDigestPlanRows,
    type DigestPlanCell as DigestPlanCellValue,
    type DigestPlanRatingBoard,
} from '../digest-plan-fact.util';

/*
 * Дайджест при планах по дням, пока план дня ещё неизвестен (дозапрос не
 * начался: пауза, ожидание расчёта отчёта того же дня — или идёт): ячейки,
 * итог, рейтинг и плитка презентаций пишут «загружаем», а не «план не
 * задан». «Не задан» — только когда планы дня пришли без значения.
 */

const DATE = '2026-12-16';
const NOT_SET_CELL = 'план не задан';
const NOT_SET_BOARD = 'План не задан никому';
const NOT_SET_PRES = 'цель «Презентации» не задана';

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

const count = (byType: Record<string, number> = {}) => ({
    total: Object.values(byType).reduce((sum, value) => sum + value, 0),
    byType,
});

const employee = (userId: number): DigestEmployee => ({
    userId,
    name: `Сотр ${userId}`,
    plannedAtStart: count({ call: 40 }),
    planned: count(),
    plannedBeyond: count(),
    done: count({ call: 20 }),
    notHeld: count(),
    postponed: count(),
    expired: count(),
    documents: count(),
    sales: 0,
    refusals: 0,
    noresultReasons: {},
    calls: null,
    records: [],
    plannedAtStartRecords: [],
});

const indicator = (code: string, factKey: string): EnabledPlanIndicator =>
    ({
        code,
        unit: 'count',
        factSource: 'kpi',
        factKey,
        defaultName: code,
        displayName: code,
        periodType: 'month',
    }) as EnabledPlanIndicator;

const CALLS = indicator('calls_done', 'call_done');
const PRES = indicator('presentations_done', 'presentation_done');
const USERS = [7, 8];

const pres = (assignedId: number): DigestPresentation =>
    ({
        dealId: assignedId,
        dayStatus: 'held',
        assignedId,
        plannedAtStart: true,
        spontaneous: false,
        company: { id: 1, title: 'A' },
        complectName: null,
        sum: 0,
    }) as DigestPresentation;

const textOf = (markup: string): string => markup.replace(/<[^>]+>/g, '');

/** План дня так, как его видит дайджест (useDigestPlans). */
const planRowsOf = (store: TestStore) =>
    buildDigestPlanRows(
        USERS.map(employee),
        [CALLS],
        {},
        DATE,
        selectPlansByDayFor(store.getState(), DATE, DATE),
        selectReadyPlansStatusFor(store.getState(), DATE, DATE),
    );

/** Плитка «План руководителя на день» (useDigestPresentations). */
const presTileOf = (store: TestStore) => {
    const rows = buildPresEmployeeRows(
        USERS.map(pres),
        USERS,
        id => `#${id}`,
        PRES,
        {},
        DATE,
        selectPlansByDayFor(store.getState(), DATE, DATE),
        selectReadyPlansStatusFor(store.getState(), DATE, DATE),
    );
    const total = totalPresRow(rows);
    const [tile] = buildPresTiles(
        summarizePresentations(USERS.map(pres)),
        total.managerPlan,
        total.planExecution,
        total.planGap,
    );
    return { total, tile };
};

const cellText = (cell: DigestPlanCellValue): string =>
    textOf(
        renderToStaticMarkup(
            createElement(DigestPlanCell, {
                cell,
                unit: 'count',
                expected: 0.5,
            }),
        ),
    );

const boardText = (board: DigestPlanRatingBoard): string =>
    textOf(
        renderToStaticMarkup(createElement(DigestPlanRatingList, { board })),
    );

describe('дайджест во время расчёта отчёта: план дня ещё неизвестен', () => {
    it('отчёт того же дня считается — дозапрос ждёт, а ячейки «загружаем»', () => {
        const store = makeStore();
        // Хук ждёт отчёт: дозапроса нет, статуса нет, записей нет
        expect(
            readyPlansEnsureDelay(
                { from: DATE, to: DATE },
                { from: DATE, to: DATE, isLoading: true },
            ),
        ).toBeNull();
        const rows = planRowsOf(store);
        rows.forEach(row =>
            expect(row.cells[0]).toMatchObject({
                plan: null,
                planGap: 'loading',
            }),
        );
        const [first] = rows;
        const text = cellText(first!.cells[0]!);
        expect(text).toContain(READY_PLANS_GAP_TEXT.loading.label);
        expect(text).not.toContain(NOT_SET_CELL);
    });

    it('итог без суммы, рейтинг — «загружаются», а не «не задан никому»', () => {
        const rows = planRowsOf(makeStore());
        expect(aggregateDigestPlanCells([CALLS], rows)[0]).toMatchObject({
            plan: null,
            planGap: 'loading',
        });
        const [board] = buildDigestPlanRatingBoards([CALLS], rows);
        expect(board?.planGap).toBe('loading');
        const text = boardText(board!);
        expect(text).toContain(READY_PLANS_GAP_TEXT.loading.hint);
        expect(text).not.toContain(NOT_SET_BOARD);
    });

    it('плитка плана руководителя — «загружаем», не «цель не задана»', () => {
        const { total, tile } = presTileOf(makeStore());
        expect(total).toEqual({
            managerPlan: null,
            planExecution: null,
            planGap: 'loading',
        });
        expect(tile?.sub).toBe(READY_PLANS_GAP_TEXT.loading.label);
        expect(tile?.sub).not.toBe(NOT_SET_PRES);
    });
});

describe('планы дня пришли без значения — «не задан»', () => {
    const received = (): TestStore => {
        const store = makeStore();
        store.dispatch(
            plansActions.readyPlansReceived({
                from: DATE,
                to: DATE,
                users: [
                    {
                        userId: 7,
                        values: [
                            { code: 'calls_done', plan: null },
                            { code: 'presentations_done', plan: null },
                        ],
                    },
                    { userId: 8, values: [] },
                ],
            }),
        );
        return store;
    };

    it('ячейка и рейтинг — «не задан», причины нет', () => {
        const rows = planRowsOf(received());
        rows.forEach(row => {
            expect(row.cells[0]?.plan).toBeNull();
            expect(row.cells[0]?.planGap).toBeUndefined();
        });
        expect(cellText(rows[0]!.cells[0]!)).toContain(NOT_SET_CELL);
        const [board] = buildDigestPlanRatingBoards([CALLS], rows);
        expect(board?.planGap).toBeUndefined();
        expect(boardText(board!)).toContain(NOT_SET_BOARD);
    });

    it('плитка плана руководителя — «цель не задана»', () => {
        const { total, tile } = presTileOf(received());
        expect(total.planGap).toBeUndefined();
        expect(tile?.sub).toBe(NOT_SET_PRES);
    });
});

describe('рядовой в презентациях: чужие планы скрыты, а не «загружаем»', () => {
    it('свой план неизвестен — «загружаем»; чужие строки без причины', () => {
        const store = makeStore();
        const plansByDay = selectPlansByDayFor(store.getState(), DATE, DATE);
        const rows = buildPresEmployeeRows(
            USERS.map(pres),
            USERS,
            id => `#${id}`,
            PRES,
            {},
            DATE,
            ownReadyPlans(plansByDay ?? {}, USERS, 7),
            {},
        );
        expect(rows.find(row => row.userId === 7)?.planGap).toBe('loading');
        expect(rows.find(row => row.userId === 8)?.planGap).toBeUndefined();
    });

    it('свой план пришёл — итог без «загружаем» от чужих строк', () => {
        const store = makeStore();
        store.dispatch(
            plansActions.readyPlansReceived({
                from: DATE,
                to: DATE,
                users: [
                    {
                        userId: 7,
                        values: [{ code: 'presentations_done', plan: 2 }],
                    },
                ],
            }),
        );
        const plansByDay = selectPlansByDayFor(store.getState(), DATE, DATE);
        const rows = buildPresEmployeeRows(
            USERS.map(pres),
            USERS,
            id => `#${id}`,
            PRES,
            {},
            DATE,
            ownReadyPlans(plansByDay ?? {}, USERS, 7),
            {},
        );
        expect(totalPresRow(rows)).toEqual({
            managerPlan: 2,
            planExecution: 1,
        });
    });
});
