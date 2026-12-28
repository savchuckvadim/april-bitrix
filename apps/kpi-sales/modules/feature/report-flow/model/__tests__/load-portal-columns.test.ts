import { beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import reportReducer from '@/modules/entities/report/model/report-slice';
import departmentReducer from '@/modules/entities/department/model/department-slice';
import type { SavedFilterAnswer } from '@/modules/entities/report/lib/api/saved-filter.types';
import { discardSavedFilterRequests } from '../saved-filter-request';
import { loadSavedFilter } from '../report-flow-thunks';

/*
 * Открытие отчёта: колонки портала по умолчанию доходят до сотрудника без
 * сохранённого фильтра, личный выбор ими не перебивается. Сеть замокана.
 */

const { getSaved } = vi.hoisted(() => ({
    getSaved: vi.fn<() => Promise<SavedFilterAnswer>>(),
}));

vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = vi.fn();
        getSaved = getSaved;
    },
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

const USER = { ID: 7, LAST_NAME: 'Менеджер' } as unknown as BXUser;

const makeStore = () => {
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            report: reportReducer,
            department: departmentReducer,
        }),
    }) as unknown as { dispatch: AppDispatch; getState: () => RootState };
    store.dispatch(appActions.setAppData({ domain: 'p.bitrix24.ru', user: USER }));
    return store;
};

const load = async (answer: SavedFilterAnswer) => {
    getSaved.mockResolvedValue(answer);
    const store = makeStore();
    await store.dispatch(loadSavedFilter());
    return store.getState().report;
};

beforeEach(() => {
    discardSavedFilterRequests();
    getSaved.mockReset();
});

describe('loadSavedFilter — колонки портала', () => {
    it('фильтра нет — отчёт открывается с набором портала', async () => {
        const report = await load({
            filter: null,
            defaultActions: ['call_done'],
        });
        expect(report.savedFilter).toEqual(['call_done']);
        expect(report.defaultActions).toEqual(['call_done']);
        expect(report.savedFilterApplied).toBe(true);
    });

    it('личный выбор главнее, набор портала запоминается для сохранения', async () => {
        const report = await load({
            filter: {
                version: 2,
                actions: ['call_plan'],
                dates: { mode: 'month' },
                selection: null,
                legacyUserIds: null,
            },
            defaultActions: ['call_done'],
        });
        expect(report.savedFilter).toEqual(['call_plan']);
        expect(report.defaultActions).toEqual(['call_done']);
    });

    it('сбой запроса — видны все колонки, цепочка идёт дальше', async () => {
        getSaved.mockRejectedValue(new Error('сеть'));
        const store = makeStore();
        await store.dispatch(loadSavedFilter());
        const { report } = store.getState();
        expect(report.savedFilter).toBeNull();
        expect(report.defaultActions).toEqual([]);
        expect(report.savedFilterApplied).toBe(true);
    });
});
