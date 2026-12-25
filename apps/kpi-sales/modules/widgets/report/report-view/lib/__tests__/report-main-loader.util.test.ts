import { beforeEach, describe, expect, it } from 'vitest';
import {
    REPORT_LONG_WAIT_MS,
    REPORT_MAIN_LOADER_DELAY_MS,
} from '../report-blocks.consts';
import {
    resolveReportMainLoader,
    trackReportWait,
    type ReportMainLoaderSource,
} from '../report-main-loader.util';
import { rememberReportWait, resetReportWaitMemory } from '../report-wait.memory';

const SINCE = 1_000_000;
const KEY = '2026-11-01|2026-11-20|1_2';
const waiting: ReportMainLoaderSource = {
    isFetched: true,
    wait: { requestKey: KEY, since: SINCE },
};
const done: ReportMainLoaderSource = { isFetched: true, wait: null };

const at = (
    elapsed: number,
    report: ReportMainLoaderSource = waiting,
    calling: ReportMainLoaderSource = done,
    blocking: 'report' | 'calling' | null = 'report',
) => resolveReportMainLoader(blocking, { report, calling }, SINCE + elapsed);

describe('resolveReportMainLoader', () => {
    it('первые 3 секунды — каркас, дальше — лоадер', () => {
        const before = at(REPORT_MAIN_LOADER_DELAY_MS - 1);
        expect(before.isShown).toBe(false);
        expect(before.changesAt).toBe(SINCE + REPORT_MAIN_LOADER_DELAY_MS);

        const after = at(REPORT_MAIN_LOADER_DELAY_MS);
        expect(after.isShown).toBe(true);
        expect(after.isLongWait).toBe(false);
        expect(after.countdownSec).toBe(60);
        expect(after.changesAt).toBe(SINCE + REPORT_LONG_WAIT_MS);
    });

    it('после 63 с — подсказка долгого расчёта, счётчик кончился', () => {
        const late = at(REPORT_LONG_WAIT_MS + 5_000);
        expect(late).toMatchObject({
            isShown: true,
            isLongWait: true,
            countdownSec: 0,
            changesAt: null,
        });
    });

    it('источник не ждёт (цифры, снимок, предварительные) — лоадера нет', () => {
        expect(at(120_000, done).isShown).toBe(false);
    });

    it('первое открытие — лоадер сразу, счётчик не больше 60', () => {
        const first = { ...waiting, isFetched: false };
        expect(at(0, first)).toMatchObject({
            isShown: true,
            isLongWait: false,
            countdownSec: 60,
            changesAt: SINCE + REPORT_LONG_WAIT_MS,
        });
        expect(at(2_000, first).countdownSec).toBe(60);
        expect(at(10_000, first).countdownSec).toBe(53);
    });

    it('ошибка — лоадер уходит', () => {
        const wait = trackReportWait(waiting.wait, 'failed', KEY, SINCE + 9_000);
        expect(at(9_000, { isFetched: false, wait }).isShown).toBe(false);
    });

    it('вид «Звонки» смотрит на звонки, а не на события', () => {
        expect(at(9_000, waiting, done, 'calling').isShown).toBe(false);
        expect(at(9_000, done, waiting, 'calling').isShown).toBe(true);
        expect(at(9_000, done, waiting, 'report').isShown).toBe(false);
    });

    it('вкладка без главного источника лоадера не показывает', () => {
        expect(at(9_000, waiting, waiting, null).isShown).toBe(false);
    });
});

describe('отсчёт ожидания', () => {
    beforeEach(resetReportWaitMemory);

    it('тот же запрос продолжает отсчёт (смена вкладки туда-обратно)', () => {
        rememberReportWait('report', 'pending', KEY, SINCE);
        const again = rememberReportWait('report', 'pending', KEY, SINCE + 5_000);
        expect(again?.since).toBe(SINCE);
    });

    it('новый период — новый отсчёт', () => {
        rememberReportWait('report', 'pending', KEY, SINCE);
        const next = rememberReportWait('report', 'pending', 'other', SINCE + 5_000);
        expect(next?.since).toBe(SINCE + 5_000);
    });

    it('после ответа тот же период ждётся заново', () => {
        rememberReportWait('report', 'pending', KEY, SINCE);
        expect(rememberReportWait('report', 'ready', KEY, SINCE + 1)).toBeNull();
        const again = rememberReportWait('report', 'pending', KEY, SINCE + 8_000);
        expect(again?.since).toBe(SINCE + 8_000);
    });
});
