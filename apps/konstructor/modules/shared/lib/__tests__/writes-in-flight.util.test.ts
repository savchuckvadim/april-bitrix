import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWritesInFlight } from '../writes-in-flight.util';

const WAIT_MS = 1000;

/** Запись, которую тест заканчивает сам. */
const openWrite = () => {
    let finish!: () => void;
    let fail!: (error: Error) => void;
    const write = new Promise<void>((resolve, reject) => {
        finish = resolve;
        fail = reject;
    });
    return { write, finish, fail };
};

/** Закончилось ли ожидание к этому моменту. */
const watch = (settled: Promise<void>) => {
    const state = { isDone: false };
    void settled.then(() => {
        state.isDone = true;
    });
    return state;
};

afterEach(() => {
    vi.useRealTimers();
});

describe('записи, которых ждёт документ', () => {
    it('ожидание кончается вместе с последней записью, законченные ему не мешают', async () => {
        const writes = createWritesInFlight(WAIT_MS);
        await writes.track(Promise.resolve('готово'));
        const [first, second] = [openWrite(), openWrite()];
        void writes.track(first.write);
        void writes.track(second.write);

        const waiting = writes.settle();
        const state = watch(waiting);
        first.finish();
        await Promise.resolve();
        expect(state.isDone).toBe(false);

        second.finish();
        await waiting;
        expect(state.isDone).toBe(true);
    });

    it('запись сорвалась: ошибку получает тот, кто писал, ожидание просто кончается', async () => {
        const writes = createWritesInFlight(WAIT_MS);
        const { write, fail } = openWrite();
        const tracked = writes.track(write);
        const waiting = writes.settle();
        fail(new Error('Битрикс отказал'));
        await expect(tracked).rejects.toThrow('Битрикс отказал');
        await expect(waiting).resolves.toBeUndefined();
    });

    it('Битрикс завис: дольше предела документ не ждёт', async () => {
        vi.useFakeTimers();
        const writes = createWritesInFlight(WAIT_MS);
        void writes.track(openWrite().write);
        const waiting = writes.settle();
        await vi.advanceTimersByTimeAsync(WAIT_MS);
        await expect(waiting).resolves.toBeUndefined();
    });
});
