import { describe, expect, it } from 'vitest';
import { createLatestWriteQueue } from '../latest-write-queue.util';

/** Запись, которую тест завершает сам. */
const deferred = () => {
    let resolve: () => void = () => undefined;
    let reject: (error: Error) => void = () => undefined;
    const promise = new Promise<void>((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

/** Дать стартовать записи, поставленной в очередь. */
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

describe('очередь записей «последний выбор»', () => {
    it('одна запись выполняется и отдаёт результат', async () => {
        const enqueue = createLatestWriteQueue();
        await expect(enqueue(async () => 'A')).resolves.toEqual({ ran: true, value: 'A', isLatest: true });
    });

    it('быстрая смена: пока первая в пути, из ожидающих выполняется только последняя', async () => {
        const enqueue = createLatestWriteQueue();
        const started: string[] = [];
        const first = deferred();
        const a = enqueue(async () => {
            started.push('A');
            await first.promise;
            return 'A';
        });
        await tick();
        const b = enqueue(async () => {
            started.push('B');
            return 'B';
        });
        const c = enqueue(async () => {
            started.push('C');
            return 'C';
        });
        await tick();
        // C ждёт конца A: ответы не обгоняют друг друга
        expect(started).toEqual(['A']);
        first.resolve();
        // пока шла A, выбрали ещё раз: её итог уже не итог выбора
        await expect(a).resolves.toEqual({ ran: true, value: 'A', isLatest: false });
        await expect(b).resolves.toEqual({ ran: false });
        await expect(c).resolves.toEqual({ ran: true, value: 'C', isLatest: true });
        expect(started).toEqual(['A', 'C']);
    });

    it('два выбора в одном такте — выполняется только последний', async () => {
        const enqueue = createLatestWriteQueue();
        const a = enqueue(async () => 'A');
        const b = enqueue(async () => 'B');
        await expect(a).resolves.toEqual({ ran: false });
        await expect(b).resolves.toEqual({ ran: true, value: 'B', isLatest: true });
    });

    it('ошибка записи очередь не останавливает', async () => {
        const enqueue = createLatestWriteQueue();
        const failing = deferred();
        const a = enqueue(() => failing.promise);
        await tick();
        const b = enqueue(async () => 'B');
        failing.reject(new Error('сеть'));
        await expect(a).rejects.toThrow('сеть');
        await expect(b).resolves.toEqual({ ran: true, value: 'B', isLatest: true });
    });
});
