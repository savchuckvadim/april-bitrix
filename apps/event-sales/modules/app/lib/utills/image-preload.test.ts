import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    IDLE_FALLBACK_DELAY_MS,
    ImagePreloader,
    scheduleIdle,
} from './image-preload';

/** Картинка-дублёр: decode() завершается по команде теста. */
class FakeImage {
    decoding = '';
    src = '';
    private settle: { resolve: () => void; reject: () => void } | null = null;

    decode(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.settle = { resolve, reject };
        });
    }

    load(): void {
        this.settle?.resolve();
    }

    fail(): void {
        this.settle?.reject();
    }
}

const setup = () => {
    const created: FakeImage[] = [];
    const preloader = new ImagePreloader(() => {
        const image = new FakeImage();
        created.push(image);
        return image as unknown as HTMLImageElement;
    });
    return { preloader, created };
};

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('ImagePreloader', () => {
    it('грузит с decoding=async и готов только после decode()', async () => {
        const { preloader, created } = setup();
        preloader.preload('/a.webp');

        expect(created).toHaveLength(1);
        expect(created[0]?.src).toBe('/a.webp');
        expect(created[0]?.decoding).toBe('async');
        expect(preloader.isReady('/a.webp')).toBe(false);

        created[0]?.load();
        await flush();
        expect(preloader.isReady('/a.webp')).toBe(true);
    });

    it('один адрес — одна загрузка', () => {
        const { preloader, created } = setup();
        preloader.preloadAll(['/a.webp', '/a.webp', '/b.webp']);
        preloader.preload('/a.webp');
        expect(created.map(image => image.src)).toEqual([
            '/a.webp',
            '/b.webp',
        ]);
    });

    it('после сбоя — не готов и пробует снова при следующем вызове', async () => {
        const { preloader, created } = setup();
        preloader.preload('/a.webp');
        created[0]?.fail();
        await flush();

        expect(preloader.isReady('/a.webp')).toBe(false);
        preloader.preload('/a.webp');
        expect(created).toHaveLength(2);
    });
});

describe('scheduleIdle', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('на сервере (нет window) ничего не делает', () => {
        const task = vi.fn();
        const cancel = scheduleIdle(task);
        cancel();
        expect(task).not.toHaveBeenCalled();
    });

    it('есть requestIdleCallback — ставит задачу в простой, отмена снимает', () => {
        const requestIdleCallback = vi.fn(() => 7);
        const cancelIdleCallback = vi.fn();
        vi.stubGlobal('window', { requestIdleCallback, cancelIdleCallback });

        const task = vi.fn();
        const cancel = scheduleIdle(task);
        expect(requestIdleCallback).toHaveBeenCalledTimes(1);

        cancel();
        expect(cancelIdleCallback).toHaveBeenCalledWith(7);
    });

    it('нет requestIdleCallback — откладывает через setTimeout', () => {
        vi.useFakeTimers();
        vi.stubGlobal('window', {
            setTimeout: globalThis.setTimeout,
            clearTimeout: globalThis.clearTimeout,
        });

        const task = vi.fn();
        scheduleIdle(task);
        vi.advanceTimersByTime(IDLE_FALLBACK_DELAY_MS - 1);
        expect(task).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(task).toHaveBeenCalledTimes(1);
    });
});
