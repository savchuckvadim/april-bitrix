import { afterEach, describe, expect, it, vi } from 'vitest';
import { enqueueProviderSync, pendingProviderSync } from './provider-syncs.util';

const DOMAIN = 'gsirk.bitrix24.ru';
const held = () => {
    let release: () => void = () => undefined;
    const promise = new Promise<void>(resolve => (release = resolve));
    return { promise, release };
};

afterEach(() => {
    vi.useRealTimers();
});

describe('очередь смен поставщика', () => {
    it('смены одной сделки идут по порядку, другая сделка не ждёт', async () => {
        const order: string[] = [];
        const first = held();
        const a = enqueueProviderSync(DOMAIN, 1, async () => {
            await first.promise;
            order.push('первая');
        });
        const b = enqueueProviderSync(DOMAIN, 1, async () => void order.push('вторая'));
        await enqueueProviderSync(DOMAIN, 2, async () => void order.push('другая сделка'));
        first.release();
        await Promise.all([a, b]);

        expect(order).toEqual(['другая сделка', 'первая', 'вторая']);
    });

    it('сбой одной смены следующую не останавливает, после очереди ждать нечего', async () => {
        const failed = enqueueProviderSync(DOMAIN, 3, () => Promise.reject(new Error('сеть')));
        const next = vi.fn(async () => undefined);
        const queued = enqueueProviderSync(DOMAIN, 3, next);

        await expect(failed).rejects.toThrow('сеть');
        await queued;
        expect(next).toHaveBeenCalledOnce();
        await pendingProviderSync(DOMAIN, 3);
        expect(pendingProviderSync(DOMAIN, 3)).toBeNull();
    });

    it('зависшая смена держит ожидающего не дольше предела', async () => {
        vi.useFakeTimers();
        const hung = held();
        void enqueueProviderSync(DOMAIN, 4, () => hung.promise);
        const waited = vi.fn();
        void pendingProviderSync(DOMAIN, 4, 4000)?.then(waited);

        await vi.advanceTimersByTimeAsync(3999);
        expect(waited).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(waited).toHaveBeenCalledOnce();
    });

    it('зависшая смена не держит следующую дольше 20 секунд, после них ждать нечего', async () => {
        vi.useFakeTimers();
        void enqueueProviderSync(DOMAIN, 5, () => held().promise);
        const next = vi.fn(async () => undefined);
        void enqueueProviderSync(DOMAIN, 5, next);

        await vi.advanceTimersByTimeAsync(19999);
        expect(next).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(next).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(0);
        expect(pendingProviderSync(DOMAIN, 5)).toBeNull();
    });

    it('после зависшей смены остальные идут по одной, сохранение их ждёт', async () => {
        vi.useFakeTimers();
        const order: string[] = [];
        const slow = (name: string) => async () => {
            order.push(`${name} начата`);
            await new Promise(resolve => setTimeout(resolve, 1000));
            order.push(`${name} закончена`);
        };
        void enqueueProviderSync(DOMAIN, 6, () => held().promise);
        void enqueueProviderSync(DOMAIN, 6, slow('вторая'));
        void enqueueProviderSync(DOMAIN, 6, slow('третья'));

        await vi.advanceTimersByTimeAsync(20500);
        expect(pendingProviderSync(DOMAIN, 6)).not.toBeNull();
        await vi.advanceTimersByTimeAsync(2000);
        expect(order).toEqual(['вторая начата', 'вторая закончена', 'третья начата', 'третья закончена']);
    });
});
