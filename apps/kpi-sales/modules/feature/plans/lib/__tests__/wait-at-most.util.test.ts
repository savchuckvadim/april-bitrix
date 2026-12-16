import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitAtMost } from '../wait-at-most.util';

/*
 * Ожидание с пределом (выгрузка Excel ждёт готовые планы): дождались —
 * true, и таймер снят; вышло время — false.
 */

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('waitAtMost', () => {
    it('успел — true, висящего таймера нет', async () => {
        await expect(
            waitAtMost(Promise.resolve('готово'), 1_000),
        ).resolves.toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('отказ — тоже конец ожидания', async () => {
        await expect(
            waitAtMost(Promise.reject(new Error('Network Error')), 1_000),
        ).resolves.toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('не успел — false ровно по пределу', async () => {
        const never = new Promise<void>(() => undefined);
        let result: boolean | undefined;
        void waitAtMost(never, 1_000).then(value => {
            result = value;
        });
        await vi.advanceTimersByTimeAsync(999);
        expect(result).toBeUndefined();
        await vi.advanceTimersByTimeAsync(1);
        expect(result).toBe(false);
    });
});
