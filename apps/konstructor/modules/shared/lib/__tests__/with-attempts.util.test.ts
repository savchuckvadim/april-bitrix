import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withAttempts } from '../with-attempts.util';

/** Чтение, без которого дальше нельзя: короткий сбой переживается, зависший сервер не держит экран. */
describe('withAttempts', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('сбой, потом ответ: вызывающий сбоя не видит', async () => {
        const run = vi.fn(async () => 'готово').mockRejectedValueOnce(new Error('нет связи'));
        const result = withAttempts(run);

        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe('готово');
        expect(run).toHaveBeenCalledTimes(2);
    });

    it('сбой каждый раз: три попытки, наружу уходит последняя ошибка', async () => {
        const run = vi.fn(async () => {
            throw new Error('нет связи');
        });
        const result = expect(withAttempts(run)).rejects.toThrow('нет связи');

        await vi.runAllTimersAsync();

        await result;
        expect(run).toHaveBeenCalledTimes(3);
    });

    it('сервер завис: отказ через 20 секунд со всеми повторами', async () => {
        const run = vi.fn(() => new Promise<string>(() => undefined));
        const failed = vi.fn();
        void withAttempts(run).catch(failed);

        await vi.advanceTimersByTimeAsync(19_900);
        expect(failed).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(200);

        expect(failed).toHaveBeenCalledWith(new Error('сервер не ответил вовремя'));
        expect(run).toHaveBeenCalledTimes(2);
    });
});
