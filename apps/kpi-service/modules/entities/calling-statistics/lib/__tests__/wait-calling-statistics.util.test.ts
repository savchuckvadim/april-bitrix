import { describe, expect, it, vi } from 'vitest';
import {
    CALLING_POLL_INTERVAL_MS,
    CALLING_WAIT_LIMIT_MS,
    waitCallingStatistics,
} from '../wait-calling-statistics.util';

const item = { user: { ID: '1' }, userName: 'Иван', callings: [] } as never;
const ready = { status: 'ready', data: [item] } as const;
const queued = { status: 'queued' } as const;

/** Часы, которые двигает только sleep. */
const fakeClock = () => {
    let time = 0;
    return {
        now: () => time,
        sleep: vi.fn(async (ms: number) => {
            time += ms;
        }),
    };
};

describe('waitCallingStatistics', () => {
    it('готовый ответ отдаёт сразу, без ожидания', async () => {
        const clock = fakeClock();
        const request = vi.fn().mockResolvedValue({ ...ready });

        await expect(
            waitCallingStatistics({ request, ...clock }),
        ).resolves.toEqual([item]);
        expect(request).toHaveBeenCalledTimes(1);
        expect(request).toHaveBeenCalledWith(false);
        expect(clock.sleep).not.toHaveBeenCalled();
    });

    it('пока расчёт идёт, повторяет запрос с паузой', async () => {
        const clock = fakeClock();
        const request = vi
            .fn()
            .mockResolvedValueOnce({ ...queued })
            .mockResolvedValueOnce({ ...queued })
            .mockResolvedValueOnce({ ...ready });

        await expect(
            waitCallingStatistics({ request, ...clock }),
        ).resolves.toEqual([item]);
        expect(request).toHaveBeenCalledTimes(3);
        expect(clock.sleep).toHaveBeenCalledTimes(2);
        expect(clock.sleep).toHaveBeenCalledWith(CALLING_POLL_INTERVAL_MS);
    });

    it('сохранённая ошибка в первом ответе — один раз просит пересчитать', async () => {
        const clock = fakeClock();
        const request = vi
            .fn()
            .mockResolvedValueOnce({ status: 'error', message: 'старая' })
            .mockResolvedValueOnce({ ...queued })
            .mockResolvedValueOnce({ ...ready });

        await expect(
            waitCallingStatistics({ request, ...clock }),
        ).resolves.toEqual([item]);
        expect(request.mock.calls).toEqual([[false], [true], [false]]);
    });

    it('ошибка самого расчёта — исключение с текстом бэка, без второго пересчёта', async () => {
        const clock = fakeClock();
        const request = vi
            .fn()
            .mockResolvedValueOnce({ ...queued })
            .mockResolvedValueOnce({ status: 'error', message: 'Битрикс занят' });

        await expect(
            waitCallingStatistics({ request, ...clock }),
        ).rejects.toThrow('Битрикс занят');
        expect(request).not.toHaveBeenCalledWith(true);
    });

    it('не ждёт вечно: по истечении предела — исключение', async () => {
        const clock = fakeClock();
        const request = vi.fn().mockResolvedValue({ ...queued });

        await expect(
            waitCallingStatistics({ request, ...clock }),
        ).rejects.toThrow('не посчиталась вовремя');
        expect(clock.now()).toBeGreaterThanOrEqual(CALLING_WAIT_LIMIT_MS);
    });

    it('готово без данных — пустой список', async () => {
        const request = vi.fn().mockResolvedValue({ status: 'ready' });

        await expect(
            waitCallingStatistics({ request, ...fakeClock() }),
        ).resolves.toEqual([]);
    });
});
