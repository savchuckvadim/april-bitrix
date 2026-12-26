import { describe, expect, it, vi } from 'vitest';
import { createSnapshotWrites, snapshotWritesOf } from './snapshot-writes.util';

/** Запрос, который тест завершает сам. */
const deferred = <T = void>() => {
    let resolve!: (value: T) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<T>((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

describe('порядок записей слепка сделки', () => {
    it('дописывание ждёт сохранение в пути и только потом читает запись', async () => {
        const writes = createSnapshotWrites();
        const saving = deferred();
        const read = vi.fn(async () => 'запись');
        const write = vi.fn(async () => undefined);

        void writes.save(() => saving.promise);
        const amended = writes.amend(read, write);
        await tick();
        expect(read).not.toHaveBeenCalled();

        saving.resolve();
        await amended;
        expect(read).toHaveBeenCalledTimes(1);
        expect(write).toHaveBeenCalledWith('запись');
    });

    it('упавшее сохранение дописывание не держит', async () => {
        const writes = createSnapshotWrites();
        const write = vi.fn(async () => undefined);
        const saved = writes.save(() => Promise.reject(new Error('сеть')));

        await expect(saved).rejects.toThrow('сеть');
        await writes.amend(async () => 'запись', write);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('сохранение началось за время чтения: запись читается заново, прежняя не пишется', async () => {
        const writes = createSnapshotWrites();
        const reading = deferred<string>();
        const saving = deferred();
        const read = vi.fn<() => Promise<string>>().mockReturnValueOnce(reading.promise).mockResolvedValue('новая');
        const write = vi.fn(async () => undefined);

        const amended = writes.amend(read, write);
        await tick();
        void writes.save(() => saving.promise);
        reading.resolve('старая');
        await tick();
        expect(write).not.toHaveBeenCalled();

        saving.resolve();
        await amended;
        expect(write.mock.calls).toEqual([['новая']]);
    });

    it('сохранение ждёт дописывание, запрос которого уже ушёл', async () => {
        const writes = createSnapshotWrites();
        const amending = deferred();
        const request = vi.fn(async () => undefined);

        const amended = writes.amend(async () => 'запись', () => amending.promise);
        await tick();
        const saved = writes.save(request);
        await tick();
        expect(request).not.toHaveBeenCalled();

        amending.resolve();
        await Promise.all([amended, saved]);
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('дописывание упало или оборвалось по пределу — сохранение всё равно уходит, следующее дописывание тоже', async () => {
        const writes = createSnapshotWrites();
        const amending = deferred();
        const amended = writes.amend(async () => 'запись', () => amending.promise);
        await tick();
        const request = vi.fn(async () => undefined);
        const saved = writes.save(request);

        amending.reject(new Error('сеть'));
        await expect(amended).rejects.toThrow('сеть');
        await saved;
        expect(request).toHaveBeenCalledTimes(1);

        const write = vi.fn(async () => undefined);
        await writes.amend(async () => 'запись', write);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('дописывание оборвалось: следующие сохранения его больше не ждут', async () => {
        const writes = createSnapshotWrites();
        const amending = deferred();
        const amended = writes.amend(async () => 'запись', () => amending.promise);
        await tick();
        amending.reject(new Error('timeout'));
        await expect(amended).rejects.toThrow('timeout');

        const request = vi.fn(async () => undefined);
        void writes.save(request);
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('сохранение, вставшее за дописыванием, и дописывание за ним друг друга не блокируют', async () => {
        const writes = createSnapshotWrites();
        const amending = deferred();
        const order: string[] = [];
        const first = writes.amend(async () => 'запись', () => amending.promise);
        await tick();
        const saved = writes.save(async () => {
            order.push('сохранение');
        });
        const second = writes.amend(
            async () => 'запись',
            async () => {
                order.push('дописывание');
            },
        );

        amending.resolve();
        await Promise.all([first, saved, second]);
        expect(order).toEqual(['сохранение', 'дописывание']);
    });

    it('пока сохранение ждало, началось новое: прежняя сборка не уходит и отдаёт результат новой', async () => {
        const writes = createSnapshotWrites();
        const ready = deferred();
        const sending = deferred();
        const old = vi.fn(async () => undefined);
        const isOldDone = vi.fn();

        const first = writes.save(old, { ready: ready.promise });
        const second = writes.save(() => sending.promise);
        void first.then(isOldDone);
        ready.resolve();
        await tick();
        expect(old).not.toHaveBeenCalled();
        expect(isOldDone).not.toHaveBeenCalled();

        sending.resolve();
        await Promise.all([first, second]);
        expect(isOldDone).toHaveBeenCalledTimes(1);
    });

    it('ждут два сохранения, новое готово раньше: уходит одно, его сбой виден обоим', async () => {
        const writes = createSnapshotWrites();
        const [readyOld, readyNew] = [deferred(), deferred()];
        const old = vi.fn(async () => undefined);
        const results = Promise.allSettled([
            writes.save(old, { ready: readyOld.promise }),
            writes.save(() => Promise.reject(new Error('сеть')), { ready: readyNew.promise }),
        ]);

        readyNew.resolve();
        await tick();
        readyOld.resolve();

        expect((await results).map(result => result.status)).toEqual(['rejected', 'rejected']);
        expect(old).not.toHaveBeenCalled();
    });

    it('новое сохранение — другого периода: уходят оба', async () => {
        const writes = createSnapshotWrites();
        const ready = deferred();
        const current = vi.fn(async () => undefined);
        const next = vi.fn(async () => undefined);
        const saves = [
            writes.save(current, { ready: ready.promise }),
            writes.save(next, { ready: ready.promise, recordKey: '555' }),
        ];

        ready.resolve();
        await Promise.all(saves);
        expect(current).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledTimes(1);
    });

    it('новых сохранений не было: дождалось и ушло', async () => {
        const writes = createSnapshotWrites();
        const ready = deferred();
        const request = vi.fn(async () => undefined);
        const saved = writes.save(request, { ready: ready.promise });
        await tick();
        expect(request).not.toHaveBeenCalled();

        ready.resolve();
        await saved;
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('несколько дописываний подряд: из ожидающих выполняется последнее', async () => {
        const writes = createSnapshotWrites();
        const reading = deferred<string>();
        const written: string[] = [];
        const write = (name: string) => async () => {
            written.push(name);
        };

        const first = writes.amend(() => reading.promise, write('первое'));
        await tick();
        const second = writes.amend(async () => 'запись', write('второе'));
        const third = writes.amend(async () => 'запись', write('третье'));
        reading.resolve('запись');
        await Promise.all([first, second, third]);

        expect(written).toEqual(['первое', 'третье']);
    });

    it('у каждой сделки свой порядок: чужое сохранение не держит', async () => {
        const write = vi.fn(async () => undefined);
        void snapshotWritesOf('d', 901).save(() => deferred().promise);

        await snapshotWritesOf('d', 902).amend(async () => 'запись', write);

        expect(write).toHaveBeenCalledTimes(1);
        expect(snapshotWritesOf('d', 902)).toBe(snapshotWritesOf('d', 902));
    });
});

describe('сохранения одной записи идут строго по одному', () => {
    it('два сохранения подряд (новая сделка): в полёте один запрос, второй уходит после ответа на первый', async () => {
        const writes = createSnapshotWrites();
        const first = deferred();
        const second = vi.fn(async () => undefined);
        let inFlight = 0;
        let maxInFlight = 0;
        const tracked = (request: () => Promise<void>) => async () => {
            inFlight += 1;
            maxInFlight = Math.max(maxInFlight, inFlight);
            try {
                await request();
            } finally {
                inFlight -= 1;
            }
        };

        const saved = [
            writes.save(tracked(() => first.promise), { fingerprint: () => 'сборка-1' }),
            writes.save(tracked(second), { fingerprint: () => 'сборка-2' }),
        ];
        await tick();
        expect(second).not.toHaveBeenCalled();

        first.resolve();
        await Promise.all(saved);
        expect(second).toHaveBeenCalledTimes(1);
        expect(maxInFlight).toBe(1);
    });

    it('дождалось запроса в полёте, и тело то же — второй раз не уходит; сохранение отдаёт успех', async () => {
        const writes = createSnapshotWrites();
        const first = deferred();
        const request = vi.fn(() => first.promise);

        const saved = [
            writes.save(request, { fingerprint: () => 'сборка' }),
            writes.save(request, { fingerprint: () => 'сборка' }),
        ];
        first.resolve();
        await Promise.all(saved);
        expect(request).toHaveBeenCalledTimes(1);

        // за ожиданием другое тело — уходит
        const flying = deferred();
        const changed = vi.fn(async () => undefined);
        const pair = [
            writes.save(() => flying.promise, { fingerprint: () => 'сборка-3' }),
            writes.save(changed, { fingerprint: () => 'другая' }),
        ];
        flying.resolve();
        await Promise.all(pair);
        expect(changed).toHaveBeenCalledTimes(1);
    });

    it('без запроса в полёте то же тело уходит: запись на сервере могли поменять (другая вкладка, ⟳)', async () => {
        const writes = createSnapshotWrites();
        await writes.save(async () => undefined, { fingerprint: () => 'сборка' });

        const again = vi.fn(async () => undefined);
        await writes.save(again, { fingerprint: () => 'сборка' });
        expect(again).toHaveBeenCalledTimes(1);
    });

    it('запрос в полёте упал — тот, кто его ждал, шлёт то же тело сам', async () => {
        const writes = createSnapshotWrites();
        const failing = deferred();
        const retry = vi.fn(async () => undefined);

        const first = writes.save(() => failing.promise, { fingerprint: () => 'сборка' });
        const second = writes.save(retry, { fingerprint: () => 'сборка' });
        failing.reject(new Error('сеть'));
        await expect(first).rejects.toThrow('сеть');
        await second;
        expect(retry).toHaveBeenCalledTimes(1);
    });

    it('дописывание между запросом и ждущим сохранением: то же тело уходит снова', async () => {
        const writes = createSnapshotWrites();
        const flying = deferred();
        const again = vi.fn(async () => undefined);

        const first = writes.save(() => flying.promise, { fingerprint: () => 'сборка' });
        // дописывание ждёт сохранения в пути, затем меняет запись
        const amended = writes.amend(async () => 'запись', async () => undefined);
        flying.resolve();
        await first;
        await amended;
        // ждать некого: отпечатки после дописывания не в счёт
        await writes.save(again, { fingerprint: () => 'сборка' });
        expect(again).toHaveBeenCalledTimes(1);
    });

    it('пока запрос в полёте, ждут двое: уходит последнее, прежнее отдаёт его результат', async () => {
        const writes = createSnapshotWrites();
        const flying = deferred();
        const middle = vi.fn(async () => undefined);
        const last = vi.fn(async () => undefined);

        const first = writes.save(() => flying.promise);
        const second = writes.save(middle);
        const third = writes.save(last);
        flying.resolve();
        await Promise.all([first, second, third]);

        expect(middle).not.toHaveBeenCalled();
        expect(last).toHaveBeenCalledTimes(1);
    });

    it('сохранения разных записей (периоды сервисного отдела) друг друга не ждут', async () => {
        const writes = createSnapshotWrites();
        const current = deferred();
        const next = vi.fn(async () => undefined);

        void writes.save(() => current.promise);
        void writes.save(next, { recordKey: '555' });
        expect(next).toHaveBeenCalledTimes(1);
        current.resolve();
    });
});
