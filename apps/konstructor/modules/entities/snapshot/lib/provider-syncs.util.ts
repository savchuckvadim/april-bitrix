/** Дольше сохранение сделки смену поставщика не ждёт: обычно она укладывается в секунду. */
const WAIT_LIMIT_MS = 4000;

const syncsByDeal = new Map<string, Promise<void>>();
const keyOf = (domain: string, dealId: number): string => `${domain}:${dealId}`;

/**
 * Смены поставщика одной сделки — по порядку: каждая перечитывает сделку и
 * дописывает слепок. Ответы не обгоняют друг друга, и незнакомый номер
 * достаётся поставщику, от которого ушли первым. Сбой очередь не останавливает.
 */
export const enqueueProviderSync = (domain: string, dealId: number, task: () => Promise<void>): Promise<void> => {
    const key = keyOf(domain, dealId);
    const run = (syncsByDeal.get(key) ?? Promise.resolve()).then(task);
    const tail = run
        .catch(() => undefined)
        .then(() => {
            if (syncsByDeal.get(key) === tail) syncsByDeal.delete(key);
        });
    syncsByDeal.set(key, tail);
    return run;
};

/** Незаконченные смены поставщика этой сделки, с пределом ожидания; их нет — null. */
export const pendingProviderSync = (domain: string, dealId: number, limitMs = WAIT_LIMIT_MS): Promise<void> | null => {
    const tail = syncsByDeal.get(keyOf(domain, dealId));
    if (!tail) return null;
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<void>(resolve => {
        timer = setTimeout(resolve, limitMs);
    });
    return Promise.race([tail, deadline]).finally(() => clearTimeout(timer));
};
