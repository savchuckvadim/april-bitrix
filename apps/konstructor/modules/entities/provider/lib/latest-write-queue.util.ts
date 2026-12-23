/** Итог записи из очереди: выполнена или пропущена ради более поздней. */
export type QueuedWrite<T> = { ran: true; value: T } | { ran: false };

/**
 * Очередь записей, в которой выполняется только последняя из ожидающих. Пока
 * идёт запись, новые ждут её конца; перед стартом запись, за которой уже
 * поставили следующую, пропускается. Ответы не обгоняют друг друга, и на
 * сервере остаётся последний выбор. Ошибка записи очередь не останавливает.
 */
export const createLatestWriteQueue = () => {
    let tail: Promise<unknown> = Promise.resolve();
    let latest = 0;

    return <T>(task: () => Promise<T>): Promise<QueuedWrite<T>> => {
        latest += 1;
        const ticket = latest;
        const run = tail.then(async (): Promise<QueuedWrite<T>> => {
            if (ticket !== latest) return { ran: false };
            return { ran: true, value: await task() };
        });
        tail = run.catch(() => undefined);
        return run;
    };
};
