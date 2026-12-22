import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settleWithin } from '../settle-within.util';

describe('settleWithin', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('ответ до срока — значение', async () => {
        await expect(settleWithin(Promise.resolve(5), 1000)).resolves.toEqual({ timedOut: false, value: 5 });
    });

    it('ответа нет — по сроку timedOut, поздний ответ не мешает', async () => {
        let answer: (value: number) => void = () => undefined;
        const late = new Promise<number>(resolve => {
            answer = resolve;
        });
        const settled = settleWithin(late, 1000);
        await vi.advanceTimersByTimeAsync(1000);
        await expect(settled).resolves.toEqual({ timedOut: true });
        answer(7);
    });

    it('ошибка до срока пробрасывается', async () => {
        await expect(settleWithin(Promise.reject(new Error('сбой')), 1000)).rejects.toThrow('сбой');
    });
});
