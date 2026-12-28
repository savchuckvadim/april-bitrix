import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppLayoutKind } from '@/modules/app/lib/layout/app-layout-kind';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import {
    NO_SAVED_FILTER,
    type SavedFilterAnswer,
} from '@/modules/entities/report/lib/api/saved-filter.types';
import reportReducer from '@/modules/entities/report/model/report-slice';
import departmentReducer, {
    departmentActions,
} from '@/modules/entities/department/model/department-slice';
import { makeCurrentUser } from '@/modules/entities/department/__tests__/department-fixtures';
import {
    digestActions,
    digestReducer,
    fetchDigest,
    type DigestRequest,
    type DigestResponse,
} from '@/modules/entities/digest';
import { startReportChainListeners } from '@/modules/feature/report-flow/model/listeners/report-chain.listener';
import { resetReportFlowMemory } from '@/modules/feature/report-flow/model/report-queue.util';
import { selectDigestAutoRequestKey } from '../digest-auto-request.selector';

/*
 * Дайджест не отправляет запрос по выбору сотрудников по умолчанию, пока не
 * применён сохранённый фильтр (иначе при входе уходило два тяжёлых расчёта:
 * по умолчанию и по сохранённому). Цепочка отчёта и loadSavedFilter —
 * настоящие; сеть (сохранённый фильтр, дайджест) и журнал замоканы, расчёт
 * отчёта — метка.
 *
 * Хук useDigestReport без React: на каждое новое значение
 * selectDigestAutoRequestKey — fetchDigest(), как его эффект по ключу.
 * Подписка видит каждое промежуточное состояние, React-эффект — не больше,
 * поэтому «один запрос» здесь значит «не больше одного» и в виджете.
 */

const { getSaved, getDigest } = vi.hoisted(() => ({
    getSaved: vi.fn<() => Promise<SavedFilterAnswer>>(),
    getDigest: vi.fn<(dto: DigestRequest) => Promise<DigestResponse>>(),
}));

vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        getSaved = getSaved;
        save = vi.fn();
    },
}));
vi.mock('@/modules/entities/digest/lib/api/digest-helper', () => ({
    DigestHelper: class {
        get = getDigest;
    },
}));
vi.mock('@/modules/feature/report-flow/model/ensure-report-data.thunk', () => ({
    ensureReportData: () => ({ type: 'test/ensureReportData' }),
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({
    logClient: vi.fn(),
}));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
    subscribe: (listener: () => void) => () => void;
}

type TestListener = ListenerMiddlewareInstance<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>;

const user = (id: number): BXUser =>
    ({ ID: id, NAME: `Имя${id}` }) as unknown as BXUser;

const USERS = [user(1), user(2), user(3)];
const REAL_USER = { ID: 99, LAST_NAME: 'Руководитель' } as unknown as BXUser;
const DATE = '2026-12-18';

const READY = {
    status: 'ready',
    data: { generatedAt: '2026-12-18T09:00:00.000Z' },
} as unknown as DigestResponse;

/** Структура отделов: видимы 1–3, выбор по умолчанию — переданный. */
const structure = (defaultSelected: BXUser[] = USERS) =>
    departmentActions.setStructure({
        isMulti: false,
        multipleTag: null,
        departments: [],
        currentUser: makeCurrentUser(),
        visibleUsers: USERS,
        visibleGroups: [],
        isHeadManager: true,
        defaultSelected,
    });

/** Сохранённый фильтр с выбором сотрудников (legacy-список id). */
const saved = (userIds: number[]): SavedFilterAnswer => ({
    filter: {
        version: 1,
        actions: [],
        dates: { mode: 'month' },
        selection: null,
        legacyUserIds: userIds,
    },
    defaultActions: [],
});

/** Ответ, который отдаём, когда скажет тест. */
const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    let reject: (reason: Error) => void = () => undefined;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
};

const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** Эффект хука дайджеста: новый ключ → fetchDigest(). */
const driveDigest = (store: TestStore): void => {
    let last: string | null = null;
    store.subscribe(() => {
        const key = selectDigestAutoRequestKey(store.getState());
        if (key === last) return;
        last = key;
        if (key) void store.dispatch(fetchDigest());
    });
};

const makeStore = (layout: AppLayoutKind = 'report'): TestStore => {
    const listener = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            report: reportReducer,
            department: departmentReducer,
            digest: digestReducer,
        }),
        middleware: getDefault => getDefault().prepend(listener.middleware),
    });
    startReportChainListeners(listener as unknown as TestListener);
    const testStore = store as unknown as TestStore;

    testStore.dispatch(
        appActions.setAppData({ domain: 'test.bitrix24.ru', user: REAL_USER }),
    );
    testStore.dispatch(appActions.setLayoutKind(layout));
    testStore.dispatch(digestActions.setDate(DATE));
    driveDigest(testStore);
    return testStore;
};

/** Выборки отправленных запросов дайджеста: отсортированные id через «_». */
const requested = (): string[] =>
    getDigest.mock.calls.map(([dto]) =>
        dto.filters.departament
            .map(bxUser => Number(bxUser.ID))
            .sort((a, b) => a - b)
            .join('_'),
    );

beforeEach(() => {
    resetReportFlowMemory();
    getSaved.mockReset();
    getDigest.mockReset();
    getDigest.mockResolvedValue(READY);
});

describe('дайджест ждёт применения сохранённого фильтра', () => {
    it('структура пришла, фильтр грузится — запроса нет; потом один, по сохранённому выбору', async () => {
        const filter = deferred<SavedFilterAnswer>();
        getSaved.mockReturnValueOnce(filter.promise);
        const store = makeStore();

        store.dispatch(structure());
        await flush();
        expect(store.getState().department.status).toBe('ready');
        expect(selectDigestAutoRequestKey(store.getState())).toBeNull();
        expect(getDigest).not.toHaveBeenCalled();

        filter.resolve(saved([3]));
        await flush();
        expect(requested()).toEqual(['3']);
        expect(selectDigestAutoRequestKey(store.getState())).toBe(
            `day|${DATE}|${DATE}|3`,
        );
    });

    it('сохранённого фильтра нет — один запрос по выбору по умолчанию', async () => {
        getSaved.mockResolvedValueOnce(NO_SAVED_FILTER);
        const store = makeStore();

        store.dispatch(structure());
        await flush();
        expect(requested()).toEqual(['1_2_3']);
    });

    it('фильтр не загрузился — дайджест всё равно грузится по выбору по умолчанию', async () => {
        const filter = deferred<SavedFilterAnswer>();
        getSaved.mockReturnValueOnce(filter.promise);
        const store = makeStore();

        store.dispatch(structure());
        await flush();
        expect(getDigest).not.toHaveBeenCalled();

        filter.reject(new Error('сеть'));
        await flush();
        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(requested()).toEqual(['1_2_3']);
    });

    it('цепочка отложена («Разборы звонков») — запрос после перехода в отчёт, один', async () => {
        getSaved.mockResolvedValueOnce(saved([2]));
        const store = makeStore('bare');

        store.dispatch(structure());
        await flush();
        expect(store.getState().report.chainDeferred).toBe(true);
        expect(getSaved).not.toHaveBeenCalled();
        expect(getDigest).not.toHaveBeenCalled();

        store.dispatch(appActions.setLayoutKind('report'));
        await flush();
        expect(store.getState().report.chainDeferred).toBe(false);
        expect(requested()).toEqual(['2']);
    });

    it('смена выборки и дня после применения — новые запросы, та же выборка — нет', async () => {
        getSaved.mockResolvedValueOnce(NO_SAVED_FILTER);
        const store = makeStore();
        store.dispatch(structure());
        await flush();
        expect(requested()).toEqual(['1_2_3']);

        store.dispatch(departmentActions.setDepartmentCurrent([USERS[0]!]));
        await flush();
        expect(requested()).toEqual(['1_2_3', '1']);

        // Тот же состав новым массивом — ключ тот же, запроса нет.
        store.dispatch(departmentActions.setDepartmentCurrent([user(1)]));
        await flush();
        expect(getDigest).toHaveBeenCalledTimes(2);

        store.dispatch(digestActions.shiftDay(-1));
        await flush();
        expect(getDigest).toHaveBeenCalledTimes(3);
        expect(getDigest.mock.calls[2]?.[0].filters.date).toBe('2026-12-17');
    });

    it('новая структура («Смотреть как…») снова ждёт свой фильтр — раннего запроса нет', async () => {
        getSaved.mockResolvedValueOnce(NO_SAVED_FILTER);
        const store = makeStore();
        store.dispatch(structure());
        await flush();
        expect(requested()).toEqual(['1_2_3']);

        const viewedFilter = deferred<SavedFilterAnswer>();
        getSaved.mockReturnValueOnce(viewedFilter.promise);
        store.dispatch(departmentActions.setLoading());
        store.dispatch(structure([USERS[0]!, USERS[1]!]));
        await flush();
        expect(store.getState().report.savedFilterApplied).toBe(false);
        expect(selectDigestAutoRequestKey(store.getState())).toBeNull();
        expect(getDigest).toHaveBeenCalledTimes(1);

        viewedFilter.resolve(saved([3]));
        await flush();
        expect(requested()).toEqual(['1_2_3', '3']);
    });

    it('публичная страница без domain — ключа нет и после фильтра', async () => {
        getSaved.mockResolvedValueOnce(NO_SAVED_FILTER);
        const store = makeStore();
        store.dispatch(appActions.setAppData({ domain: '', user: REAL_USER }));
        store.dispatch(structure());
        await flush();
        expect(store.getState().report.savedFilterApplied).toBe(true);
        expect(selectDigestAutoRequestKey(store.getState())).toBeNull();
        expect(getDigest).not.toHaveBeenCalled();
    });
});
