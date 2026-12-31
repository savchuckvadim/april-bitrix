import { settleWithin } from './settle-within.util';

export interface AttemptOptions {
    /** Сколько раз пробовать всего */
    attempts?: number;
    /** Пауза между попытками */
    delayMs?: number;
    /** Сколько ждать одну попытку */
    timeoutMs?: number;
    /** Сколько ждать всего, со всеми повторами и паузами */
    totalMs?: number;
}

const pause = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Чтение из Битрикса или с бэка, без которого дальше нельзя: попытка, до двух
 * повторов с паузой, у каждой свой предел ожидания. Зависший сервер держит не
 * дольше общего предела. Последняя ошибка уходит вызывающему.
 */
export const withAttempts = async <T>(
    run: () => Promise<T>,
    { attempts = 3, delayMs = 400, timeoutMs = 10_000, totalMs = 20_000 }: AttemptOptions = {},
): Promise<T> => {
    const deadline = Date.now() + totalMs;
    for (let attempt = 1; ; attempt += 1) {
        const delay = delayMs * attempt;
        try {
            const settled = await settleWithin(run(), Math.min(timeoutMs, deadline - Date.now()));
            if (settled.timedOut) throw new Error('сервер не ответил вовремя');
            return settled.value;
        } catch (error) {
            if (attempt >= attempts || Date.now() + delay >= deadline) throw error;
            await pause(delay);
        }
    }
};
