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
