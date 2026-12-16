import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { READY_PLANS_ENSURE_DELAY_MS } from '../plans-by-day.consts';
import {
    readyPlansEnsureDelay,
    scheduleReadyPlansEnsure,
} from '../ready-plans-ensure.util';

/*
 * Когда useEnsureReadyPlans дозапрашивает готовые планы. Ответ KPI-отчёта
 * приносит планы только за свой период (report.date): ждать его есть
 * смысл, лишь когда просим тот же период. Дайджест просит «date|date» —
 * его запрос уходит сразу, даже пока отчёт месяца считается.
 */

const MONTH = { from: '2026-12-01', to: '2026-12-31' };
const DAY = { from: '2026-12-16', to: '2026-12-16' };

describe('readyPlansEnsureDelay', () => {
    it('период не совпадает с отчётом — сразу, хоть отчёт и считается', () => {
        expect(readyPlansEnsureDelay(DAY, { ...MONTH, isLoading: true })).toBe(
            0,
        );
        expect(
            readyPlansEnsureDelay(DAY, { ...MONTH, isLoading: false }),
        ).toBe(0);
    });

    it('тот же период, отчёт считается — ждём его (null)', () => {
        expect(
            readyPlansEnsureDelay(MONTH, { ...MONTH, isLoading: true }),
        ).toBeNull();
    });

    it('тот же период, отчёт посчитан — короткая пауза', () => {
        expect(
            readyPlansEnsureDelay(MONTH, { ...MONTH, isLoading: false }),
        ).toBe(READY_PLANS_ENSURE_DELAY_MS);
    });

    it('совпадение — по обеим датам: день внутри месяца отчёта — другой период', () => {
        expect(
            readyPlansEnsureDelay(
                { from: MONTH.from, to: MONTH.from },
                { ...MONTH, isLoading: true },
            ),
        ).toBe(0);
    });
});

describe('scheduleReadyPlansEnsure', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('0 — запрос уходит сразу, без таймера', () => {
        const run = vi.fn();
        const cancel = scheduleReadyPlansEnsure(0, run);
        expect(run).toHaveBeenCalledTimes(1);
        expect(cancel).toBeUndefined();
    });

    it('null — ждём отчёт: запроса нет, сколько ни жди', () => {
        const run = vi.fn();
        expect(scheduleReadyPlansEnsure(null, run)).toBeUndefined();
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS * 10);
        expect(run).not.toHaveBeenCalled();
    });

    it('пауза — запрос после неё; отмена эффекта снимает таймер', () => {
        const run = vi.fn();
        scheduleReadyPlansEnsure(READY_PLANS_ENSURE_DELAY_MS, run);
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS - 1);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(run).toHaveBeenCalledTimes(1);

        const cancelled = vi.fn();
        const cancel = scheduleReadyPlansEnsure(
            READY_PLANS_ENSURE_DELAY_MS,
            cancelled,
        );
        cancel?.();
        vi.advanceTimersByTime(READY_PLANS_ENSURE_DELAY_MS);
        expect(cancelled).not.toHaveBeenCalled();
    });
});
