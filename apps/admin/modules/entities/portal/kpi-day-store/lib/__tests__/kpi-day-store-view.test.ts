import { describe, expect, it } from 'vitest';
import {
    KPI_DAY_STORE_MODE_LABELS,
    KPI_DAY_STORE_TEXT,
} from '../../consts/kpi-day-store.const';
import type {
    KpiDayStoreDay,
    KpiDayStoreJobsResult,
    KpiDayStoreStatus,
} from '../../model';
import {
    checkText,
    currentMonth,
    historyPeriod,
    jobsResultText,
    kpiDayRows,
    kpiDayStatusTone,
    monthPeriod,
    resolveKpiDayStoreMode,
    shortDateTime,
} from '../kpi-day-store-view';

/*
 * Блок «Хранилище KPI» в карточке портала: период месяца и истории, строки
 * дней (звонки рядом с записями, старый бэк без звонков), подписи режима,
 * сверки и ответа «уже идёт» — словами, без кодов.
 */

const TODAY = new Date(2026, 11, 15, 10, 0);

const day = (
    date: string,
    patch: Partial<KpiDayStoreDay> = {},
): KpiDayStoreDay => ({
    day: date,
    status: 'ok',
    rowsCount: 10,
    syncedAt: '2026-12-15T02:31:10.000Z',
    closed: true,
    closedAt: '2026-12-15T02:31:12.000Z',
    error: null,
    check: null,
    ...patch,
});

const summary = { ok: 2, error: 0, missing: 0, closed: 2, rows: 20 };

const status = (withCalls: boolean): KpiDayStoreStatus => ({
    domain: 'april-garant.bitrix24.ru',
    from: '2026-12-01',
    to: '2026-12-02',
    summary,
    days: [
        day('2026-12-01'),
        day('2026-12-02', { status: 'error', error: 'обрезано' }),
    ],
    ...(withCalls
        ? { calls: { summary, days: [day('2026-12-02', { rowsCount: 300 })] } }
        : {}),
});

describe('периоды', () => {
    it('текущий месяц — по сегодня, прошлый — целиком', () => {
        expect(currentMonth(TODAY)).toBe('2026-12');
        expect(monthPeriod('2026-12', TODAY)).toEqual({
            from: '2026-12-01',
            to: '2026-12-15',
        });
        expect(monthPeriod('2026-02', TODAY)).toEqual({
            from: '2026-02-01',
            to: '2026-02-28',
        });
    });

    it('нераспознанный месяц — текущий', () => {
        expect(monthPeriod('мусор', TODAY)).toEqual({
            from: '2026-12-01',
            to: '2026-12-15',
        });
    });

    it('история: выбранный месяц и месяцы до него', () => {
        expect(historyPeriod('2026-12', 1, TODAY)).toEqual({
            from: '2026-12-01',
            to: '2026-12-15',
        });
        expect(historyPeriod('2026-12', 3, TODAY)).toEqual({
            from: '2026-10-01',
            to: '2026-12-15',
        });
        expect(historyPeriod('2026-01', 12, TODAY)).toEqual({
            from: '2025-02-01',
            to: '2026-01-31',
        });
    });
});

describe('режим', () => {
    it('значение настройки → режим; пусто и мусор — выключено', () => {
        expect(resolveKpiDayStoreMode('shadow')).toBe('shadow');
        expect(resolveKpiDayStoreMode('on')).toBe('on');
        expect(resolveKpiDayStoreMode(null)).toBe('off');
        expect(resolveKpiDayStoreMode('ON')).toBe('off');
    });

    it('подписи режимов — без кодов', () => {
        expect(Object.values(KPI_DAY_STORE_MODE_LABELS)).toEqual([
            'выключено',
            'сверка',
            'включено',
        ]);
    });
});

describe('строки дней', () => {
    it('звонки — рядом с записями того же дня; дня нет у звонков — пусто', () => {
        const rows = kpiDayRows(status(true));
        expect(
            rows.map(row => [row.day, row.calls?.rowsCount ?? null]),
        ).toEqual([
            ['2026-12-01', null],
            ['2026-12-02', 300],
        ]);
    });

    it('старый бэк без звонков — у всех строк звонков нет', () => {
        expect(kpiDayRows(status(false)).every(row => row.calls === null)).toBe(
            true,
        );
    });

    it('тон состояния дня', () => {
        expect(kpiDayStatusTone('ok')).toBe('success');
        expect(kpiDayStatusTone('error')).toBe('destructive');
        expect(kpiDayStatusTone('missing')).toBe('muted');
    });
});

describe('подписи', () => {
    it('сверка — числами, не сверяли — прочерк', () => {
        expect(checkText(null)).toBe(KPI_DAY_STORE_TEXT.noCheck);
        expect(
            checkText({
                checkedAt: '2026-12-15T06:12:00.000Z',
                from: '2026-12-14',
                to: '2026-12-14',
                matched: 412,
                matchedNonZero: 380,
                mismatched: 1,
                skipped: 0,
                notes: [],
                sample: ['сотрудник 7 call_done: 12 → 11'],
            }),
        ).toBe('совпало 412 (ненулевых 380), разошлось 1, пропущено 0');
    });

    it('не загружался — прочерк вместо даты', () => {
        expect(shortDateTime(null)).toBe(KPI_DAY_STORE_TEXT.closedNo);
        expect(shortDateTime('мусор')).toBe(KPI_DAY_STORE_TEXT.closedNo);
    });

    it('ответ «уже идёт» — понятной фразой с пояснением сервера', () => {
        const result: KpiDayStoreJobsResult = {
            domain: 'april-garant.bitrix24.ru',
            from: '2026-12-01',
            to: '2026-12-15',
            status: 'already-running',
            message: 'У портала уже идёт загрузка хранилища.',
            months: [],
            jobId: null,
        };
        expect(jobsResultText(result)).toBe(
            `${KPI_DAY_STORE_TEXT.alreadyRunning}. У портала уже идёт загрузка хранилища.`,
        );
        expect(
            jobsResultText({ ...result, status: 'queued', message: '' }),
        ).toBe(KPI_DAY_STORE_TEXT.queued);
        expect(jobsResultText(result)).not.toContain('already-running');
    });
});
