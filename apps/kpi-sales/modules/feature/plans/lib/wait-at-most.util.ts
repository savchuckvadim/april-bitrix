/**
 * Дождаться promise, но не дольше ms. true — дождались (исход не важен:
 * отказ тоже конец ожидания), false — вышло время. Таймер снимается, как
 * только promise завершился: висящих таймеров не остаётся.
 */
export const waitAtMost = (
    promise: Promise<unknown>,
    ms: number,
): Promise<boolean> =>
    new Promise<boolean>(resolve => {
        const timer = setTimeout(() => resolve(false), ms);
        const finish = () => {
            clearTimeout(timer);
            resolve(true);
        };
        promise.then(finish, finish);
    });
