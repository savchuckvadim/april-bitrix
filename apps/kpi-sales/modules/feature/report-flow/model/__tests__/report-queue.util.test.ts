import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    isLoadedKey,
    isSavedFilterApplied,
    markLoadedKey,
    markSavedFilterApplied,
    needsRequest,
    REPORT_FLOW_FAST_POLL_INTERVAL_MS,
    REPORT_FLOW_FAST_POLLS,
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
    resolveReportFlowRequestKey,
    restartPollPace,
    schedulePoll,
    setCurrentKey,
} from '../report-queue.util';

const DATE = { from: '2026-11-01', to: '2026-11-20' };
const user = (id: number) => ({ ID: id });

beforeEach(() => {
    resetReportFlowMemory();
});

describe('resolveReportFlowRequestKey', () => {
    it('ключ — период и отсортированные ID выбранных сотрудников', () => {
        expect(
            resolveReportFlowRequestKey(DATE, [user(3), user(1)], [user(9)]),
        ).toBe('2026-11-01|2026-11-20|1_3');
    });

    it('никто не выбран — берутся все видимые, как в запросах', () => {
        expect(
            resolveReportFlowRequestKey(DATE, [], [user(2), user(1)]),
        ).toBe('2026-11-01|2026-11-20|1_2');
    });

    it('нет периода или сотрудников — запрашивать нечего', () => {
        expect(
            resolveReportFlowRequestKey({ from: '', to: DATE.to }, [user(1)], []),
        ).toBeNull();
        expect(
            resolveReportFlowRequestKey({ from: DATE.from, to: '' }, [user(1)], []),
        ).toBeNull();
        expect(resolveReportFlowRequestKey(DATE, [], [])).toBeNull();
    });
});

describe('память «загружено»', () => {
    it('отметка ставится на вид источника и ключ', () => {
        markLoadedKey('report', 'A');
        expect(isLoadedKey('report', 'A')).toBe(true);
        expect(isLoadedKey('report', 'B')).toBe(false);
        expect(isLoadedKey('calling', 'A')).toBe(false);
    });

    it('новый ключ вытесняет прежний', () => {
        markLoadedKey('report', 'A');
        markLoadedKey('report', 'B');
        expect(isLoadedKey('report', 'A')).toBe(false);
        expect(isLoadedKey('report', 'B')).toBe(true);
    });

    it('сброс очищает отметки и готовность фильтра', () => {
        markLoadedKey('calling', 'A');
        markSavedFilterApplied();
        resetReportFlowMemory();
        expect(isLoadedKey('calling', 'A')).toBe(false);
        expect(isSavedFilterApplied()).toBe(false);
    });
});

describe('needsRequest', () => {
    const IDLE = { isLoading: false, failure: null };
    const LOADING = { isLoading: true, failure: null };
    const FAILED = {
        isLoading: false,
        failure: { kind: 'transport', keepsData: false, forceRefresh: false },
    } as const;

    it('ничего не загружено и не запрашивается — нужно', () => {
        expect(needsRequest('report', 'A', IDLE)).toBe(true);
    });

    it('загружено для ключа — не нужно', () => {
        markLoadedKey('report', 'A');
        expect(needsRequest('report', 'A', IDLE)).toBe(false);
    });

    it('запрашивается прямо сейчас по этому ключу — не нужно', () => {
        setCurrentKey('report', 'A');
        expect(needsRequest('report', 'A', LOADING)).toBe(false);
    });

    it('идёт запрос по другому ключу — по этому нужно', () => {
        setCurrentKey('report', 'B');
        expect(needsRequest('report', 'A', LOADING)).toBe(true);
    });

    it('запрос по текущему ключу упал — сам не повторяется', () => {
        setCurrentKey('report', 'A');
        expect(needsRequest('report', 'A', FAILED)).toBe(false);
    });

    it('упал запрос по другому ключу — по этому нужно (смена фильтра)', () => {
        setCurrentKey('report', 'B');
        expect(needsRequest('report', 'A', FAILED)).toBe(true);
    });

    it('ключ текущий, запрос закончился без ошибки и без данных — нужно', () => {
        setCurrentKey('report', 'A');
        expect(needsRequest('report', 'A', IDLE)).toBe(true);
    });
});

describe('опрос: первые — чаще', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        resetReportFlowMemory();
        vi.useRealTimers();
    });

    /** Моменты (мс от старта), когда сработали опросы цепочки «опрос → снова в очереди». */
    const pollMoments = async (count: number): Promise<number[]> => {
        const moments: number[] = [];
        const start = Date.now();
        const poll = () => {
            moments.push(Date.now() - start);
            if (moments.length < count) schedulePoll('report', 'A', poll);
        };
        schedulePoll('report', 'A', poll);
        await vi.advanceTimersByTimeAsync(
            count * REPORT_FLOW_POLL_INTERVAL_MS,
        );
        return moments;
    };

    it(`первые ${REPORT_FLOW_FAST_POLLS} опросов — раз в 2 с, дальше — раз в 7 с`, async () => {
        setCurrentKey('report', 'A');
        const moments = await pollMoments(REPORT_FLOW_FAST_POLLS + 2);

        const gaps = moments.map((moment, index) =>
            index === 0 ? moment : moment - (moments[index - 1] ?? 0),
        );
        expect(gaps).toEqual([
            ...Array<number>(REPORT_FLOW_FAST_POLLS).fill(
                REPORT_FLOW_FAST_POLL_INTERVAL_MS,
            ),
            REPORT_FLOW_POLL_INTERVAL_MS,
            REPORT_FLOW_POLL_INTERVAL_MS,
        ]);
    });

    it('новый запрос — опросы снова с частых', async () => {
        setCurrentKey('report', 'A');
        await pollMoments(REPORT_FLOW_FAST_POLLS + 1);

        restartPollPace('report');
        const poll = vi.fn();
        schedulePoll('report', 'A', poll);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        expect(poll).toHaveBeenCalledTimes(1);
    });

    it('своя задержка (автоповтор после сбоя) — как задана, счёт опросов не тратит', async () => {
        setCurrentKey('report', 'A');
        const retry = vi.fn();
        schedulePoll('report', 'A', retry, REPORT_FLOW_POLL_INTERVAL_MS);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS - 1);
        expect(retry).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(retry).toHaveBeenCalledTimes(1);

        const poll = vi.fn();
        schedulePoll('report', 'A', poll);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        expect(poll).toHaveBeenCalledTimes(1);
    });

    it('счёт у событий и звонков — свой', async () => {
        setCurrentKey('report', 'A');
        setCurrentKey('calling', 'A');
        await pollMoments(REPORT_FLOW_FAST_POLLS + 1);

        const poll = vi.fn();
        schedulePoll('calling', 'A', poll);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        expect(poll).toHaveBeenCalledTimes(1);
    });
});
