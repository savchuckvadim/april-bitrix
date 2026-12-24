/** Дольше сохранение сделки смену поставщика не ждёт: обычно она укладывается в секунду. */
const WAIT_LIMIT_MS = 4000;
/** Чтение сделки из Битрикса своего предела не имеет: дольше очередь зависшую смену не держит. */
const SYNC_LIMIT_MS = 20000;

const syncsByDeal = new Map<string, Promise<void>>();
const keyOf = (domain: string, dealId: number): string => `${domain}:${dealId}`;

const within = (promise: Promise<void>, limitMs: number): Promise<void> => {
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<void>(resolve => {
        timer = setTimeout(resolve, limitMs);
    });
    return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
};

/**
 * Смены поставщика одной сделки — по порядку: каждая перечитывает сделку и
 * дописывает слепок. Ответы не обгоняют друг друга, и незнакомый номер
 * достаётся поставщику, от которого ушли первым. Сбой очередь не останавливает,
 * зависшая смена держит её не дольше SYNC_LIMIT_MS.
 */
export const enqueueProviderSync = (domain: string, dealId: number, task: () => Promise<void>): Promise<void> => {
    const key = keyOf(domain, dealId);
    const previous = syncsByDeal.get(key) ?? Promise.resolve();
    const run = previous.then(task);
    const settled = run.catch(() => undefined);
    // предел считается от начала этой смены: ожидание предыдущих в него не входит
    const tail = previous
        .then(() => within(settled, SYNC_LIMIT_MS))
        .then(() => {
            if (syncsByDeal.get(key) === tail) syncsByDeal.delete(key);
        });
    syncsByDeal.set(key, tail);
    return run;
};

/** Незаконченные смены поставщика этой сделки, с пределом ожидания; их нет — null. */
export const pendingProviderSync = (domain: string, dealId: number, limitMs = WAIT_LIMIT_MS): Promise<void> | null => {
    const tail = syncsByDeal.get(keyOf(domain, dealId));
    return tail ? within(tail, limitMs) : null;
};
