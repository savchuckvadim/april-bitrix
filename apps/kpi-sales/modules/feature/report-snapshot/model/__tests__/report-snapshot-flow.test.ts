import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BXUser } from '@workspace/bx';
import type { SwrCacheKey } from '@workspace/api/swr-cache';
import { appActions } from '@/modules/app/model/AppSlice';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { getReportData } from '@/modules/feature/report-flow/model/report-flow-thunks';
import { getCallingStatistics } from '@/modules/feature/report-flow/model/calling-statistics-flow-thunk';
import {
    isLoadedKey,
    resetReportFlowMemory,
} from '@/modules/feature/report-flow/model/report-queue.util';
import {
    DEFAULT_KEY,
    flush,
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { REPORT_SNAPSHOT_MAX_AGE_MS } from '../../consts/report-snapshot.consts';
import { buildSnapshotStorageKey } from '../../lib/snapshot-identity.util';
import { resolveSnapshotNote } from '../../lib/snapshot-note.util';
import { startReportSnapshotListeners } from '../listeners';
import { reportSnapshotReducer } from '../report-snapshot-slice';
import { resetSnapshotMemory } from '../snapshot-memory';
import {
    createTestSnapshotStorage,
    storageKeyOf,
    type TestSnapshotStorage,
} from './snapshot-test-storage';

/*
 * Снимок событий и звонков на настоящих thunk'ах запросов: подменены сетевые
 * клиенты и хранилище браузера. Пользователь стора — 99 на test.bitrix24.ru,
 * ключ запроса — DEFAULT_KEY (ноябрь, сотрудники 1 и 2).
 */

const { swr, getReport, getStatistics } = vi.hoisted(() => ({
    swr: { read: vi.fn(), write: vi.fn() },
    getReport: vi.fn<(dto: unknown) => Promise<unknown>>(),
    getStatistics: vi.fn<(dto: unknown) => Promise<unknown>>(),
}));

vi.mock('@workspace/api/swr-cache', () => ({
    readSwrCache: (key: unknown, options: unknown) => swr.read(key, options),
    writeSwrCache: (key: unknown, value: unknown) => swr.write(key, value),
}));
vi.mock('@/modules/entities/report/lib/api/report-helper', () => ({
    ReportHelper: class {
        getReport = getReport;
    },
}));
vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = vi.fn();
        getSaved = vi.fn();
    },
}));
vi.mock(
    '@/modules/entities/calling-statistics/lib/api/calling-statistics-helper',
    () => ({
        CallingStatisticsHelper: class {
            getStatistics = getStatistics;
        },
    }),
);
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

const IDENTITY = { domain: 'test.bitrix24.ru', userId: 99 };
const REPORT_ENTRY = storageKeyOf(buildSnapshotStorageKey('report', IDENTITY));
const HOUR = 60 * 60 * 1000;

const rows = (label: string) => [
    { id: 1, user: { ID: 1, NAME: label }, kpi: [] },
    { id: 2, user: { ID: 2, NAME: label }, kpi: [] },
];
const callings = (label: string) => [{ user: { ID: 1, NAME: label } }];

/** Ответ сервера, который тест отпускает сам. */
const deferred = <T>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(r => {
        resolve = r;
    });
    return { promise, resolve };
};

let storage: TestSnapshotStorage;

const seed = (
    kind: 'report' | 'calling',
    value: unknown,
    savedAt: number,
    requestKey: string = DEFAULT_KEY,
    identity = IDENTITY,
) =>
    storage.seed(
        buildSnapshotStorageKey(kind, identity),
        { requestKey, value },
        savedAt,
    );

const makeStore = (): TestStore =>
    makeReportFlowStore({
        reducers: { reportSnapshot: reportSnapshotReducer },
        startListeners: startReportSnapshotListeners,
    });

const noteOf = (store: TestStore) =>
    resolveSnapshotNote(['report', 'calling'], store.getState().reportSnapshot);

/** Запись идёт в простое (в тестах — следующим тиком), чтение — асинхронно. */
const settle = async () => {
    await flush();
    await flush();
};

/** Свежий расчёт событий «идёт»: ответ отпускает тест. */
const pendingReport = () => {
    const answer = deferred<unknown>();
    getReport.mockReturnValueOnce(answer.promise);
    return answer;
};

beforeEach(() => {
    resetReportFlowMemory();
    resetSnapshotMemory();
    storage = createTestSnapshotStorage();
    swr.read.mockReset();
    swr.write.mockReset();
    swr.read.mockImplementation((key: SwrCacheKey) => storage.read(key));
    swr.write.mockImplementation((key: SwrCacheKey, value: unknown) =>
        storage.write(key, value),
    );
    getReport.mockReset();
    getStatistics.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.restoreAllMocks();
});

describe('снимок событий — показ и замена свежим', () => {
    it('тот же ключ и пользователь — цифры прошлого раза сразу, с подписью; свежие молча заменяют', async () => {
        const savedAt = Date.now() - 2 * HOUR;
        seed('report', rows('снимок'), savedAt);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        // Расчёт ещё идёт, а на экране — цифры прошлого раза.
        expect(store.getState().report.report).toEqual(rows('снимок'));
        expect(store.getState().reportSnapshot.report).toEqual({
            requestKey: DEFAULT_KEY,
            savedAt,
            phase: 'refreshing',
        });
        expect(noteOf(store)?.text).toMatch(/^Цифры на .+ — обновляем…$/);
        expect(getReport).toHaveBeenCalledTimes(1);

        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();

        expect(store.getState().report.report).toEqual(rows('свежие'));
        expect(store.getState().reportSnapshot.report).toBeNull();
        expect(noteOf(store)).toBeNull();
    });

    it('снимок читается со сроком 7 суток', async () => {
        pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(swr.read).toHaveBeenCalledWith(
            expect.objectContaining({ domain: 'test.bitrix24.ru' }),
            { maxAgeMs: REPORT_SNAPSHOT_MAX_AGE_MS },
        );
    });

    it('свежий ответ ложится снимком на следующий раз; показ снимка его не перезаписывает', async () => {
        const savedAt = Date.now() - 2 * HOUR;
        seed('report', rows('снимок'), savedAt);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        // Показ снимка — не новая запись: время «Цифры на …» не молодеет.
        expect(swr.write).not.toHaveBeenCalled();
        expect(storage.entries.get(REPORT_ENTRY)?.savedAt).toBe(savedAt);

        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();

        expect(storage.entries.get(REPORT_ENTRY)?.value).toEqual({
            requestKey: DEFAULT_KEY,
            value: rows('свежие'),
        });
    });

    it('свежий расчёт не удался — видимая ошибка, а не «обновляем…»', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        answer.resolve({ status: 'error', message: 'расчёт упал' });
        await settle();

        const { report, reportSnapshot } = store.getState();
        expect(report.report).toEqual(rows('снимок'));
        // Ошибка видна плашкой с «Повторить» над прежними цифрами.
        expect(report.failure).not.toBeNull();
        expect(reportSnapshot.report?.phase).toBe('failed');
        expect(noteOf(store)).toEqual({
            tone: 'warning',
            text: expect.stringMatching(/^Не удалось обновить, показаны цифры на /),
        });
    });

    it('«Повторить» после ошибки — снова «обновляем…», свежие цифры снимают подпись', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const first = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        first.resolve({ status: 'error', message: 'упал' });
        await settle();
        expect(store.getState().reportSnapshot.report?.phase).toBe('failed');

        const retry = pendingReport();
        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().reportSnapshot.report?.phase).toBe('refreshing');
        expect(store.getState().report.report).toEqual(rows('снимок'));

        retry.resolve({ status: 'ready', data: rows('свежие') });
        await settle();
        expect(store.getState().reportSnapshot.report).toBeNull();
        expect(store.getState().report.report).toEqual(rows('свежие'));
    });

    it('свежий ответ пришёл раньше снимка — снимок не показывается поверх', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        getReport.mockResolvedValue({ status: 'ready', data: rows('свежие') });
        const store = makeStore();

        await store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual(rows('свежие'));
        expect(store.getState().reportSnapshot.report).toBeNull();
    });
});

describe('снимок событий — когда не показывается', () => {
    it('нет хранилища — работает как раньше: ждём свежий расчёт', async () => {
        swr.read.mockResolvedValue(null);
        swr.write.mockResolvedValue(false);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual([]);
        expect(store.getState().report.isLoading).toBe(true);
        expect(store.getState().reportSnapshot.report).toBeNull();

        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();
        expect(store.getState().report.report).toEqual(rows('свежие'));
    });

    it('хранилище отказало при чтении — работает как раньше', async () => {
        swr.read.mockRejectedValue(new Error('нет доступа'));
        pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual([]);
        expect(store.getState().reportSnapshot.report).toBeNull();
    });

    it('снимок старше 7 суток — не показывается', async () => {
        seed(
            'report',
            rows('старый'),
            Date.now() - REPORT_SNAPSHOT_MAX_AGE_MS - HOUR,
        );
        pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual([]);
    });

    it('снимок другого периода или состава — не показывается', async () => {
        seed(
            'report',
            rows('другой период'),
            Date.now() - HOUR,
            '2026-10-01|2026-10-31|1_2',
        );
        pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual([]);
    });

    it('снимок другого пользователя или портала — не показывается', async () => {
        seed('report', rows('чужой'), Date.now() - HOUR, DEFAULT_KEY, {
            domain: 'test.bitrix24.ru',
            userId: 100,
        });
        seed('report', rows('другой портал'), Date.now() - HOUR, DEFAULT_KEY, {
            domain: 'other.bitrix24.ru',
            userId: 99,
        });
        pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();

        expect(store.getState().report.report).toEqual([]);
    });

    it('«Смотреть как…» — снимок не читается и не пишется', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();
        store.dispatch(
            appActions.setViewAsUser({ ID: 7 } as unknown as BXUser),
        );

        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().report.report).toEqual([]);

        answer.resolve({ status: 'ready', data: rows('чужие цифры') });
        await settle();
        expect(swr.write).not.toHaveBeenCalled();
    });

    it('публичная ссылка /share — снимок не читается и не пишется', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();
        store.dispatch(appActions.setPublicMode(true));

        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().report.report).toEqual([]);

        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();
        expect(swr.write).not.toHaveBeenCalled();
    });

    it('пролистанный период (не ключ открытия) снимком не пишется', async () => {
        getReport.mockResolvedValueOnce({ status: 'ready', data: rows('ноябрь') });
        const store = makeStore();
        await store.dispatch(getReportData());
        await settle();

        // Второй период за сессию — следующее открытие начнётся не с него.
        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                [ReportDateType.FROM]: '2026-10-01',
                [ReportDateType.TO]: '2026-10-31',
            }),
        );
        getReport.mockResolvedValueOnce({ status: 'ready', data: rows('октябрь') });
        await store.dispatch(getReportData());
        await settle();

        expect(storage.entries.get(REPORT_ENTRY)?.value).toEqual({
            requestKey: DEFAULT_KEY,
            value: rows('ноябрь'),
        });
    });
});

describe('снимок статистики звонков', () => {
    it('показывается сразу и заменяется свежей', async () => {
        seed('calling', callings('снимок'), Date.now() - HOUR);
        const answer = deferred<unknown>();
        getStatistics.mockReturnValueOnce(answer.promise);
        const store = makeStore();

        void store.dispatch(getCallingStatistics());
        await settle();

        expect(store.getState().callingStatistics.items).toEqual(
            callings('снимок'),
        );
        expect(store.getState().reportSnapshot.calling?.phase).toBe('refreshing');

        answer.resolve({ status: 'ready', data: callings('свежие') });
        await settle();

        expect(store.getState().callingStatistics.items).toEqual(
            callings('свежие'),
        );
        expect(store.getState().reportSnapshot.calling).toBeNull();
    });

    it('ошибка свежего расчёта — видимая, снимок остаётся с предупреждением', async () => {
        seed('calling', callings('снимок'), Date.now() - HOUR);
        const answer = deferred<unknown>();
        getStatistics.mockReturnValueOnce(answer.promise);
        const store = makeStore();

        void store.dispatch(getCallingStatistics());
        await settle();
        answer.resolve({ status: 'error', message: 'упал' });
        await settle();

        expect(store.getState().callingStatistics.failure).not.toBeNull();
        expect(store.getState().callingStatistics.items).toEqual(
            callings('снимок'),
        );
        expect(store.getState().reportSnapshot.calling?.phase).toBe('failed');
    });
});

describe('снимок и вход в «Смотреть как…»', () => {
    const viewAs = (store: TestStore) =>
        store.dispatch(appActions.setViewAsUser({ ID: 7 } as unknown as BXUser));

    it('снимок событий на экране — цифры убираются вместе с подписью, ждём свежий расчёт', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().report.report).toEqual(rows('снимок'));

        viewAs(store);
        await settle();

        const { report, reportSnapshot } = store.getState();
        expect(report.report).toEqual([]);
        expect(report.isLoading).toBe(true);
        expect(reportSnapshot.report).toBeNull();
        // Ключ снова не загружен: запрос под «Смотреть как…» не гасится.
        expect(isLoadedKey('report', DEFAULT_KEY)).toBe(false);

        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();
        expect(store.getState().report.report).toEqual(rows('свежие'));
        expect(swr.write).not.toHaveBeenCalled();
    });

    it('обновление не удалось — снимок убран, ошибка без данных (с «Повторить»)', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        answer.resolve({ status: 'error', message: 'упал' });
        await settle();

        viewAs(store);
        await settle();

        const { report } = store.getState();
        expect(report.report).toEqual([]);
        expect(report.isLoading).toBe(false);
        expect(report.failure).toMatchObject({ keepsData: false });
    });

    it('снимок звонков на экране — тоже убирается', async () => {
        seed('calling', callings('снимок'), Date.now() - HOUR);
        const answer = deferred<unknown>();
        getStatistics.mockReturnValueOnce(answer.promise);
        const store = makeStore();

        void store.dispatch(getCallingStatistics());
        await settle();
        expect(store.getState().callingStatistics.items).toEqual(
            callings('снимок'),
        );

        viewAs(store);
        await settle();

        expect(store.getState().callingStatistics.items).toBeNull();
        expect(store.getState().callingStatistics.isLoading).toBe(true);
        expect(store.getState().reportSnapshot.calling).toBeNull();
    });

    it('цифры уже свежие — вход в «Смотреть как…» их не трогает', async () => {
        seed('report', rows('снимок'), Date.now() - HOUR);
        const answer = pendingReport();
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        answer.resolve({ status: 'ready', data: rows('свежие') });
        await settle();

        viewAs(store);
        await settle();

        expect(store.getState().report.report).toEqual(rows('свежие'));
        expect(isLoadedKey('report', DEFAULT_KEY)).toBe(true);
    });
});
