/** Итог ожидания с пределом: значение пришло вовремя или время вышло. */
export type Settled<T> = { timedOut: false; value: T } | { timedOut: true };

/**
 * Ждать обещание не дольше `ms`. Не успело: `{ timedOut: true }`; поздний
 * ответ или поздняя ошибка уже никуда не уходят. Ошибка до срока
 * пробрасывается как есть. Для внешних сервисов, которые могут не ответить:
 * сценарий идёт дальше запасным путём и не висит.
 */
export const settleWithin = <T>(promise: Promise<T>, ms: number): Promise<Settled<T>> =>
    new Promise<Settled<T>>((resolve, reject) => {
        const timer = setTimeout(() => resolve({ timedOut: true }), ms);
        promise.then(
            value => {
                clearTimeout(timer);
                resolve({ timedOut: false, value });
            },
            (error: unknown) => {
                clearTimeout(timer);
                reject(error);
            },
        );
    });
