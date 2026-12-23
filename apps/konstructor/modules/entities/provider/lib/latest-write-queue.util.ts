/**
 * Итог записи из очереди: выполнена (и была ли к своему концу последней) или
 * пропущена ради более поздней.
 */
export type QueuedWrite<T> = { ran: true; value: T; isLatest: boolean } | { ran: false };

/**
 * Очередь записей, в которой выполняется только последняя из ожидающих. Пока
 * идёт запись, новые ждут её конца; перед стартом запись, за которой уже
 * поставили следующую, пропускается. Ответы не обгоняют друг друга, и на
 * сервере остаётся последний выбор. Ошибка записи очередь не останавливает.
 * `isLatest` — за время записи новых не ставили: её итог и есть итог выбора.
 */
export const createLatestWriteQueue = () => {
    let tail: Promise<unknown> = Promise.resolve();
    let latest = 0;

    return <T>(task: () => Promise<T>): Promise<QueuedWrite<T>> => {
        latest += 1;
        const ticket = latest;
        const run = tail.then(async (): Promise<QueuedWrite<T>> => {
            if (ticket !== latest) return { ran: false };
            const value = await task();
            return { ran: true, value, isLatest: ticket === latest };
        });
        tail = run.catch(() => undefined);
        return run;
    };
};
