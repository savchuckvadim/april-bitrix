import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SwrCacheKey } from '@workspace/api/swr-cache';
import { getReportData } from '@/modules/feature/report-flow/model/report-flow-thunks';
import {
    REPORT_FLOW_FAST_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '@/modules/feature/report-flow/model/report-queue.util';
import { resolveReportProvisionalNote } from '@/modules/feature/report-flow/lib/report-provisional-note.util';
import {
    DEFAULT_KEY,
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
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
 * Стык снимка браузера (задача 8) и отчёта по частям (задача 7):
 * - промежуточный ответ НИКОГДА не пишется в снимок — только итог;
 * - промежуточный заменяет снимок на экране: подпись снимка уходит,
 *   появляется подпись предварительных цифр — одна, не две;
 * - на итоге подписей нет, снимок пишется как раньше.
 * Подменены сетевые клиенты и хранилище браузера; таймеры — поддельные.
 */

const { swr, getReport } = vi.hoisted(() => ({
    swr: { read: vi.fn(), write: vi.fn() },
    getReport: vi.fn<(dto: unknown) => Promise<unknown>>(),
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
            getStatistics = vi.fn();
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

const PARTIAL_AT = '2026-11-20T06:40:00.000Z';
const PARTIAL = {
    status: 'partial',
    requestKey: DEFAULT_KEY,
    data: rows('предварительные'),
    generatedAt: PARTIAL_AT,
    dataAsOf: '2026-11-20T06:31:00.000Z',
    pending: [],
};
const READY = {
    status: 'ready',
    requestKey: DEFAULT_KEY,
    data: rows('итог'),
    generatedAt: '2026-11-20T06:41:00.000Z',
};

let storage: TestSnapshotStorage;

const makeStore = (): TestStore =>
    makeReportFlowStore({
        reducers: { reportSnapshot: reportSnapshotReducer },
        startListeners: startReportSnapshotListeners,
    });

/** Подписи в шапке: снимка и предварительных цифр событий. */
const notesOf = (store: TestStore) => {
    const { reportSnapshot, report } = store.getState();
    return {
        snapshot: resolveSnapshotNote(['report', 'calling'], reportSnapshot),
        provisional: resolveReportProvisionalNote({
            provisional: report.provisional,
            isFailed: report.failure !== null,
            needsEvents: true,
            isPeriodRequestScheduled: report.isPeriodRequestScheduled,
        }),
    };
};

/** Ответ сервера, который тест отпускает сам. */
const deferred = <T>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(r => {
        resolve = r;
    });
    return { promise, resolve };
};

/**
 * Запись снимка — в простое (в тестах — следующим тиком), чтение — асинхронно.
 * Шаг — не 0: setTimeout(0), поставленный во время шага поддельных таймеров,
 * срабатывает на 1 мс позже.
 */
const settle = async () => {
    await vi.advanceTimersByTimeAsync(5);
    await vi.advanceTimersByTimeAsync(5);
};

beforeEach(() => {
    vi.useFakeTimers();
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
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('промежуточный ответ и снимок браузера', () => {
    it('partial в снимок не пишется; итог — пишется, как раньше', async () => {
        getReport.mockResolvedValueOnce(PARTIAL).mockResolvedValueOnce(READY);
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().report.report).toEqual(rows('предварительные'));
        expect(swr.write).not.toHaveBeenCalled();
        expect(storage.entries.has(REPORT_ENTRY)).toBe(false);

        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        await settle();

        expect(storage.entries.get(REPORT_ENTRY)?.value).toEqual({
            requestKey: DEFAULT_KEY,
            value: rows('итог'),
        });
    });

    it('снимок на экране → partial: снимок заменён, его подпись ушла, видна одна подпись — предварительных цифр', async () => {
        storage.seed(
            buildSnapshotStorageKey('report', IDENTITY),
            { requestKey: DEFAULT_KEY, value: rows('снимок') },
            Date.now() - 2 * HOUR,
        );
        const answer = deferred<unknown>();
        getReport.mockReturnValueOnce(answer.promise);
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        expect(store.getState().report.report).toEqual(rows('снимок'));
        expect(notesOf(store).snapshot?.text).toMatch(/^Цифры на .+ — обновляем…$/);
        expect(notesOf(store).provisional).toBeNull();

        answer.resolve(PARTIAL);
        await settle();

        expect(store.getState().report.report).toEqual(rows('предварительные'));
        expect(store.getState().reportSnapshot.report).toBeNull();
        const notes = notesOf(store);
        expect(notes.snapshot).toBeNull();
        expect(notes.provisional?.text).toMatch(/^Данные на \d\d:\d\d — обновляем…$/);
        // Предварительные цифры снимком не стали: в хранилище — прежний снимок.
        expect(storage.entries.get(REPORT_ENTRY)?.value).toEqual({
            requestKey: DEFAULT_KEY,
            value: rows('снимок'),
        });
    });

    it('итог после partial — подписей нет, снимок обновлён итогом', async () => {
        storage.seed(
            buildSnapshotStorageKey('report', IDENTITY),
            { requestKey: DEFAULT_KEY, value: rows('снимок') },
            Date.now() - 2 * HOUR,
        );
        getReport.mockResolvedValueOnce(PARTIAL).mockResolvedValueOnce(READY);
        const store = makeStore();

        void store.dispatch(getReportData());
        await settle();
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        await settle();

        const notes = notesOf(store);
        expect(notes.snapshot).toBeNull();
        expect(notes.provisional).toBeNull();
        expect(store.getState().report.report).toEqual(rows('итог'));
        expect(storage.entries.get(REPORT_ENTRY)?.value).toEqual({
            requestKey: DEFAULT_KEY,
            value: rows('итог'),
        });
    });
});
