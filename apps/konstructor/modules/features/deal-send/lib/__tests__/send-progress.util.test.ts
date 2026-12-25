import { afterEach, describe, expect, it, vi } from 'vitest';
import { DealSendProgress } from '../send-progress.util';

/** Ход отправок для шага перед документом: «принята» отдельно от «подтверждена». */

const watch = (promise: Promise<void>) => {
    const state = { done: false };
    void promise.then(() => {
        state.done = true;
    });
    return state;
};

const flush = async () => {
    for (let step = 0; step < 5; step += 1) await Promise.resolve();
};

afterEach(() => {
    vi.useRealTimers();
});

describe('DealSendProgress', () => {
    it('ожидание отпускается, когда отправку с этим номером приняли', async () => {
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        const seq = progress.begin('сборка');
        const waiting = watch(progress.wait(seq, 8000));
        await flush();
        expect(waiting.done).toBe(false);

        progress.settle(seq);
        await flush();
        expect(waiting.done).toBe(true);
    });

    it('уже принятую отправку не ждут', async () => {
        const progress = new DealSendProgress<string>();
        const seq = progress.begin('сборка');
        progress.settle(seq);
        const waiting = watch(progress.wait(seq, 8000));
        await flush();
        expect(waiting.done).toBe(true);
    });

    it('следующую отправку не отпускает принятие текущей', async () => {
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        const first = progress.begin('прежняя');
        const waiting = watch(progress.wait(progress.next, 8000));
        progress.settle(first);
        await flush();
        expect(waiting.done).toBe(false);

        progress.settle(progress.begin('новая'));
        await flush();
        expect(waiting.done).toBe(true);
    });

    it('очередь кончилась без новой отправки — ждать нечего', async () => {
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        progress.settle(progress.begin('сборка'));
        const waiting = watch(progress.wait(progress.next, 8000));

        progress.loopEnded();
        await flush();
        expect(waiting.done).toBe(true);
        expect(progress.isRunning).toBe(false);
        expect(progress.sendingBuild).toBeNull();
    });

    it('предел: не приняли за limitMs — ожидание отпускается', async () => {
        vi.useFakeTimers();
        const progress = new DealSendProgress<string>();
        const waiting = watch(progress.wait(progress.begin('сборка'), 8000));

        await vi.advanceTimersByTimeAsync(7999);
        expect(waiting.done).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(waiting.done).toBe(true);
    });

    it('отпущенное ожидание снимает свой таймер', async () => {
        vi.useFakeTimers();
        const progress = new DealSendProgress<string>();
        const seq = progress.begin('сборка');
        const waiting = watch(progress.wait(seq, 8000));
        expect(vi.getTimerCount()).toBe(1);

        progress.settle(seq);
        await flush();
        expect(waiting.done).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('отправку, не дождавшуюся за предел, следующий документ не ждёт; новую — ждёт', async () => {
        vi.useFakeTimers();
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        const hung = progress.begin('зависла');
        void progress.wait(hung, 8000);
        await vi.advanceTimersByTimeAsync(8000);

        const again = watch(progress.wait(hung, 8000));
        await flush();
        expect(again.done).toBe(true);
        expect(vi.getTimerCount()).toBe(0);

        const fresh = watch(progress.wait(progress.begin('новая'), 8000));
        await flush();
        expect(fresh.done).toBe(false);
    });

    it('предел, истёкший у ещё не начатой отправки, её не списывает', async () => {
        vi.useFakeTimers();
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        progress.begin('идущая');
        const queued = progress.next;
        void progress.wait(queued, 8000);
        await vi.advanceTimersByTimeAsync(8000);

        const seq = progress.begin('из очереди');
        expect(seq).toBe(queued);
        const waiting = watch(progress.wait(seq, 8000));
        await flush();
        expect(waiting.done).toBe(false);
    });

    it('reset отпускает ждущих и снимает таймеры', async () => {
        vi.useFakeTimers();
        const progress = new DealSendProgress<string>();
        progress.loopStarted();
        const waiting = watch(progress.wait(progress.begin('сборка'), 8000));

        progress.reset();
        await flush();
        expect(waiting.done).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
        expect(progress.isRunning).toBe(false);
        expect(progress.current).toBe(0);
    });
});
