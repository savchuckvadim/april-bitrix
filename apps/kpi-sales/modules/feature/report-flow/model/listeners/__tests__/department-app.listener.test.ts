import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import reportReducer from '@/modules/entities/report/model/report-slice';
import departmentReducer from '@/modules/entities/department/model/department-slice';
import {
    makeCurrentUser,
    makeStructure,
} from '@/modules/entities/department/__tests__/department-fixtures';
import type { DepartmentStructureDto } from '@/modules/entities/department/model';
import { NO_SAVED_FILTER } from '@/modules/entities/report/lib/api/saved-filter.types';
import { resetReportFlowMemory } from '../../report-queue.util';
import { discardSavedFilterRequests } from '../../saved-filter-request';
import { startDepartmentAppListener } from '../department-app.listener';
import { startReportChainListeners } from '../report-chain.listener';

/*
 * Старт цепочки: запрос сохранённого фильтра уходит вместе с запросом
 * структуры отделов, а применяется, когда структура пришла. Сеть замокана;
 * загрузку отчёта (ensureReportData) здесь не проверяем.
 */

const { getStructure, getSaved } = vi.hoisted(() => ({
    getStructure: vi.fn<() => Promise<DepartmentStructureDto>>(),
    getSaved: vi.fn<(domain: string, userId: number) => Promise<unknown>>(),
}));

vi.mock('@/modules/entities/department/lib/api/department-helper', () => ({
    DepartmentHelper: class {
        getStructure = getStructure;
    },
}));
vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = vi.fn();
        getSaved = getSaved;
    },
}));
vi.mock('../../ensure-report-data.thunk', () => ({
    ensureReportData: () => ({ type: 'chain/ensureReportData' }),
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

const REAL_USER = { ID: 7, LAST_NAME: 'Менеджер' } as unknown as BXUser;

/** Промис, который тест отпускает сам. */
const deferred = <T>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(r => {
        resolve = r;
    });
    return { promise, resolve };
};

const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

const makeStore = () => {
    const listener = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            report: reportReducer,
            department: departmentReducer,
        }),
        middleware: getDefault => getDefault().prepend(listener.middleware),
    });
    const typed = listener as unknown as ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >;
    startDepartmentAppListener(typed);
    startReportChainListeners(typed);
    return store;
};

beforeEach(() => {
    resetReportFlowMemory();
    discardSavedFilterRequests();
    getStructure.mockReset();
    getSaved.mockReset();
});

afterEach(() => {
    resetReportFlowMemory();
});

describe('department-app.listener — фильтр вместе со структурой', () => {
    it('запрос фильтра уходит одновременно со структурой, а не после неё', async () => {
        const structure = deferred<DepartmentStructureDto>();
        getStructure.mockReturnValue(structure.promise);
        getSaved.mockResolvedValue(NO_SAVED_FILTER);
        const store = makeStore();

        store.dispatch(appActions.setLayoutKind('report'));
        store.dispatch(
            appActions.setAppData({ domain: 'p.bitrix24.ru', user: REAL_USER }),
        );
        await flush();

        // Структура ещё не пришла — а фильтр уже спрошен.
        expect(getStructure).toHaveBeenCalledTimes(1);
        expect(getSaved).toHaveBeenCalledWith('p.bitrix24.ru', 7);
        expect(store.getState().report.savedFilterApplied).toBe(false);

        structure.resolve(makeStructure(makeCurrentUser({ userId: 7 })));
        await flush();

        // Применён уже полученный ответ — второго запроса нет.
        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(getSaved).toHaveBeenCalledTimes(1);
    });

    it('фильтр применяется, только когда пришла структура, — даже если он пришёл раньше', async () => {
        const structure = deferred<DepartmentStructureDto>();
        getStructure.mockReturnValue(structure.promise);
        getSaved.mockResolvedValue({
            filter: {
                dates: { mode: 'custom', from: '2026-12-01', to: '2026-12-10' },
                actions: [],
            },
            defaultActions: [],
        });
        const store = makeStore();

        store.dispatch(appActions.setLayoutKind('report'));
        store.dispatch(
            appActions.setAppData({ domain: 'p.bitrix24.ru', user: REAL_USER }),
        );
        await flush();
        expect(store.getState().report.savedFilterApplied).toBe(false);

        structure.resolve(makeStructure(makeCurrentUser({ userId: 7 })));
        await flush();

        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(store.getState().report.date.from).toBe('2026-12-01');
    });

    it('фильтр не загрузился — цепочка идёт дальше без него, как раньше', async () => {
        getStructure.mockResolvedValue(
            makeStructure(makeCurrentUser({ userId: 7 })),
        );
        getSaved.mockRejectedValue(new Error('сеть'));
        const store = makeStore();

        store.dispatch(appActions.setLayoutKind('report'));
        store.dispatch(
            appActions.setAppData({ domain: 'p.bitrix24.ru', user: REAL_USER }),
        );
        await flush();

        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(store.getState().report.savedFilter).toBeNull();
    });

    it('вне страниц отчёта («Разборы звонков») фильтр заранее не спрашивается', async () => {
        getStructure.mockResolvedValue(
            makeStructure(makeCurrentUser({ userId: 7 })),
        );
        getSaved.mockResolvedValue(NO_SAVED_FILTER);
        const store = makeStore();

        store.dispatch(appActions.setLayoutKind('bare'));
        store.dispatch(
            appActions.setAppData({ domain: 'p.bitrix24.ru', user: REAL_USER }),
        );
        await flush();

        expect(getSaved).not.toHaveBeenCalled();
    });

    it('ушёл с отчёта, пока грузилась структура, — по возвращении фильтр спрошен заново, а не взят ранний', async () => {
        const structure = deferred<DepartmentStructureDto>();
        getStructure.mockReturnValue(structure.promise);
        // Ранний запрос упал (сеть), свежий — отдаёт сохранённый период.
        getSaved
            .mockRejectedValueOnce(new Error('сеть'))
            .mockResolvedValueOnce({
                filter: {
                    dates: {
                        mode: 'custom',
                        from: '2026-12-01',
                        to: '2026-12-10',
                    },
                    actions: [],
                },
                defaultActions: [],
            });
        const store = makeStore();

        store.dispatch(appActions.setLayoutKind('report'));
        store.dispatch(
            appActions.setAppData({ domain: 'p.bitrix24.ru', user: REAL_USER }),
        );
        await flush();
        expect(getSaved).toHaveBeenCalledTimes(1);

        // Пока структура в пути — ушёл на страницу без отчёта.
        store.dispatch(appActions.setLayoutKind('bare'));
        structure.resolve(makeStructure(makeCurrentUser({ userId: 7 })));
        await flush();
        expect(store.getState().report.chainDeferred).toBe(true);

        store.dispatch(appActions.setLayoutKind('report'));
        await flush();

        expect(getSaved).toHaveBeenCalledTimes(2);
        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(store.getState().report.date.from).toBe('2026-12-01');
    });
});
