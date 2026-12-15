import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import reportReducer, {
    reportActions,
} from '@/modules/entities/report/model/report-slice';
import departmentReducer, {
    departmentActions,
} from '@/modules/entities/department/model/department-slice';
import { makeCurrentUser } from '@/modules/entities/department/__tests__/department-fixtures';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    reportTypeActions,
    reportTypeReducer,
} from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { resetReportDataDemands } from '../report-data-demand';
import { resetReportFlowMemory } from '../report-queue.util';
import {
    reportFilterDraftActions as draftActions,
    reportFilterDraftReducer,
} from '../filter-draft/report-filter-draft.slice';
import {
    applyFilterDraft,
    openFilterDraft,
} from '../filter-draft/report-filter-draft.thunks';
import { applyQuickPeriod } from '../quick-period.thunk';

/*
 * Быстрые периоды в шапке: применяются сразу тем же путём, что
 * «Применить», — период в действующий фильтр и запросы нужных вкладке
 * данных; сотрудники и действия не меняются, открытый черновик получает
 * тот же период.
 */

const { requests, scheduledAtRequest } = vi.hoisted(() => ({
    requests: [] as { kind: 'report' | 'calling'; from: string; to: string }[],
    /** Отметка «запрос периода запланирован» в момент запроса событий. */
    scheduledAtRequest: [] as boolean[],
}));

vi.mock('../report-flow-thunks', () => ({
    getReportData: () => (_dispatch: unknown, getState: () => RootState) => {
        const { from, to } = getState().report.date;
        requests.push({ kind: 'report', from, to });
        scheduledAtRequest.push(getState().report.isPeriodRequestScheduled);
    },
}));
vi.mock('../calling-statistics-flow-thunk', () => ({
    getCallingStatistics:
        () => (_dispatch: unknown, getState: () => RootState) => {
            const { from, to } = getState().report.date;
            requests.push({ kind: 'calling', from, to });
        },
}));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const user = (id: number): BXUser =>
    ({ ID: id, NAME: `Имя${id}` }) as unknown as BXUser;
const USERS = [user(1), user(2), user(3)];

const makeStore = (tab: EReportType = EReportType.All): TestStore => {
    const store = configureStore({
        reducer: combineReducers({
            report: reportReducer,
            department: departmentReducer,
            reportType: reportTypeReducer,
            reportFilterDraft: reportFilterDraftReducer,
        }),
    });
    store.dispatch(reportTypeActions.setCurrentReportType(tab));
    store.dispatch(
        departmentActions.setStructure({
            isMulti: false,
            multipleTag: null,
            departments: [],
            currentUser: makeCurrentUser(),
            visibleUsers: USERS,
            visibleGroups: [],
            isHeadManager: true,
            defaultSelected: [USERS[0]!],
        }),
    );
    store.dispatch(
        reportActions.setPeriod({
            mode: EReportDateMode.RANGE,
            [ReportDateType.FROM]: '2026-11-01',
            [ReportDateType.TO]: '2026-11-20',
        }),
    );
    return store as unknown as TestStore;
};

beforeEach(() => {
    requests.length = 0;
    scheduledAtRequest.length = 0;
    resetReportFlowMemory();
    resetReportDataDemands();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
});

afterEach(() => {
    vi.useRealTimers();
});

describe('applyQuickPeriod', () => {
    it('прошлая неделя: период с опорной датой и запросы событий и звонков по нему', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod({
                mode: EReportDateMode.WEEK,
                from: '2026-12-07',
                to: '2026-12-13',
                anchor: '2026-12-07',
            }),
        );
        expect(store.getState().report.date).toMatchObject({
            mode: EReportDateMode.WEEK,
            from: '2026-12-07',
            to: '2026-12-13',
            anchor: '2026-12-07',
        });
        expect(requests).toEqual([
            { kind: 'report', from: '2026-12-07', to: '2026-12-13' },
            { kind: 'calling', from: '2026-12-07', to: '2026-12-13' },
        ]);
    });

    it('текущий период без опорной даты считается от сегодня', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.MONTH, from: '', to: '' }),
        );
        expect(store.getState().report.date).toMatchObject({
            mode: EReportDateMode.MONTH,
            from: '2026-12-01',
            to: '2026-12-31',
        });
        expect(store.getState().report.date).not.toHaveProperty('anchor');
    });

    it('сотрудники и действия не меняются', () => {
        const store = makeStore();
        const before = store.getState();
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.TODAY, from: '', to: '' }),
        );
        const after = store.getState();
        expect(after.department).toBe(before.department);
        expect(after.report.filter).toBe(before.report.filter);
        expect(after.report.actions).toBe(before.report.actions);
    });

    it('вкладка без событий и звонков («Дайджест») — период меняется, запросов нет', () => {
        const store = makeStore(EReportType.DIGEST);
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.TODAY, from: '', to: '' }),
        );
        expect(store.getState().report.date.mode).toBe(EReportDateMode.TODAY);
        expect(requests).toEqual([]);
    });

    it('открытая панель: черновик получает тот же период, «Применить» его не откатывает', () => {
        const store = makeStore();
        store.dispatch(openFilterDraft());
        store.dispatch(draftActions.usersChanged([2]));
        store.dispatch(
            applyQuickPeriod({
                mode: EReportDateMode.TODAY,
                from: '2026-12-10',
                to: '2026-12-10',
                anchor: '2026-12-10',
            }),
        );
        const draft = store.getState().reportFilterDraft;
        expect(draft.isOpen).toBe(true);
        expect(draft.userIds).toEqual([2]);
        expect(draft.date).toEqual({
            mode: EReportDateMode.TODAY,
            from: '2026-12-10',
            to: '2026-12-10',
            anchor: '2026-12-10',
        });

        store.dispatch(applyFilterDraft());
        expect(store.getState().report.date).toMatchObject({
            mode: EReportDateMode.TODAY,
            from: '2026-12-10',
            anchor: '2026-12-10',
        });
    });
});

describe('опорная дата в фильтре', () => {
    it('выбор режима в панели и диапазон опорную дату сбрасывают', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod({
                mode: EReportDateMode.WEEK,
                from: '2026-12-07',
                to: '2026-12-13',
                anchor: '2026-12-07',
            }),
        );
        store.dispatch(
            reportActions.setChangedDateMode({ mode: EReportDateMode.WEEK }),
        );
        expect(store.getState().report.date).toMatchObject({
            from: '2026-12-14',
        });
        expect(store.getState().report.date).not.toHaveProperty('anchor');

        store.dispatch(
            applyQuickPeriod({
                mode: EReportDateMode.WEEK,
                from: '2026-12-07',
                to: '2026-12-13',
                anchor: '2026-12-07',
            }),
        );
        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                from: '2026-12-01',
                to: '2026-12-05',
            }),
        );
        expect(store.getState().report.date).not.toHaveProperty('anchor');
    });

    it('опорная дата не из периода — период, в который она попадает', () => {
        const store = makeStore();
        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.MONTH,
                from: '',
                to: '',
                anchor: '2026-10-17',
            }),
        );
        expect(store.getState().report.date).toMatchObject({
            from: '2026-10-01',
            to: '2026-10-31',
            anchor: '2026-10-17',
        });
    });
});

describe('applyQuickPeriod — запрос с задержкой (стрелки)', () => {
    const week = (from: string, to: string) => ({
        mode: EReportDateMode.WEEK,
        from,
        to,
        anchor: from,
    });

    it('период — сразу, запрос — после паузы; три нажатия подряд — один запрос', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        expect(store.getState().report.date.from).toBe('2026-12-07');
        vi.advanceTimersByTime(300);
        store.dispatch(
            applyQuickPeriod(week('2026-11-30', '2026-12-06'), {
                delayMs: 400,
            }),
        );
        vi.advanceTimersByTime(300);
        store.dispatch(
            applyQuickPeriod(week('2026-11-23', '2026-11-29'), {
                delayMs: 400,
            }),
        );
        expect(store.getState().report.date.from).toBe('2026-11-23');
        expect(requests).toEqual([]);
        vi.advanceTimersByTime(400);
        expect(requests).toEqual([
            { kind: 'report', from: '2026-11-23', to: '2026-11-29' },
            { kind: 'calling', from: '2026-11-23', to: '2026-11-29' },
        ]);
    });

    it('выбор режима сразу отменяет отложенный запрос стрелок', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.MONTH, from: '', to: '' }),
        );
        expect(requests.map(call => call.from)).toEqual([
            '2026-12-01',
            '2026-12-01',
        ]);
        vi.advanceTimersByTime(1000);
        expect(requests).toHaveLength(2);
    });
});

describe('applyQuickPeriod — отметка «запрос периода запланирован» (окно ~400 мс)', () => {
    const week = (from: string, to: string) => ({
        mode: EReportDateMode.WEEK,
        from,
        to,
        anchor: from,
    });
    const isScheduled = (store: TestStore) =>
        store.getState().report.isPeriodRequestScheduled;

    it('стрелка: отметка стоит с нажатия до отправки запроса и снимается после неё', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        expect(isScheduled(store)).toBe(true);
        vi.advanceTimersByTime(300);
        expect(isScheduled(store)).toBe(true);
        expect(requests).toEqual([]);

        vi.advanceTimersByTime(100);
        expect(requests).toHaveLength(2);
        expect(isScheduled(store)).toBe(false);
        // Запрос ушёл, пока отметка ещё стояла: между ними каркас не мог
        // показать строки прежнего периода.
        expect(scheduledAtRequest).toEqual([true]);
    });

    it('несколько нажатий подряд: отметка держится до единственного запроса', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        vi.advanceTimersByTime(300);
        store.dispatch(
            applyQuickPeriod(week('2026-11-30', '2026-12-06'), {
                delayMs: 400,
            }),
        );
        vi.advanceTimersByTime(300);
        expect(isScheduled(store)).toBe(true);

        vi.advanceTimersByTime(100);
        expect(isScheduled(store)).toBe(false);
        expect(requests.map(call => call.from)).toEqual([
            '2026-11-30',
            '2026-11-30',
        ]);
    });

    it('выбор режима сразу отменяет таймер и снимает отметку', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.MONTH, from: '', to: '' }),
        );
        expect(isScheduled(store)).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(isScheduled(store)).toBe(false);
        expect(requests).toHaveLength(2);
    });

    it('без задержки отметка не ставится', () => {
        const store = makeStore();
        store.dispatch(
            applyQuickPeriod({ mode: EReportDateMode.MONTH, from: '', to: '' }),
        );
        expect(isScheduled(store)).toBe(false);
        expect(scheduledAtRequest).toEqual([false]);
    });

    it('вкладка без запросов («Дайджест»): отметка снимается по таймеру', () => {
        const store = makeStore(EReportType.DIGEST);
        store.dispatch(
            applyQuickPeriod(week('2026-12-07', '2026-12-13'), {
                delayMs: 400,
            }),
        );
        vi.advanceTimersByTime(400);
        expect(isScheduled(store)).toBe(false);
        expect(requests).toEqual([]);
    });
});
