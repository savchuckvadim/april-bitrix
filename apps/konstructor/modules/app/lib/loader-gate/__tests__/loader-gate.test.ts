import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    isLoaderReleased,
    LOADER_HOLD_AFTER_READY_MS,
    scheduleLoaderHold,
} from '../loader-gate.util';
import { createReleaseSignal } from '../loader-release';

describe('когда гасить экран загрузки', () => {
    it('приложение не готово — экран загрузки остаётся, что бы ни было с выравниванием', () => {
        expect(
            isLoaderReleased({ isAppReady: false, isAligning: false, isHoldExpired: false }),
        ).toBe(false);
        expect(
            isLoaderReleased({ isAppReady: false, isAligning: true, isHoldExpired: true }),
        ).toBe(false);
    });

    it('приложение готово, выравнивание закончилось (или его нет) — гасим сразу', () => {
        expect(
            isLoaderReleased({ isAppReady: true, isAligning: false, isHoldExpired: false }),
        ).toBe(true);
    });

    it('приложение готово, выравнивание ещё идёт — экран загрузки ждёт его', () => {
        expect(
            isLoaderReleased({ isAppReady: true, isAligning: true, isHoldExpired: false }),
        ).toBe(false);
    });

    it('предел ожидания вышел — гасим, выравнивание закончится на открытом приложении', () => {
        expect(
            isLoaderReleased({ isAppReady: true, isAligning: true, isHoldExpired: true }),
        ).toBe(true);
    });

    it('предел ожидания — меньше секунды', () => {
        expect(LOADER_HOLD_AFTER_READY_MS).toBe(800);
    });
});

describe('предел ожидания выравнивания', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
    });

    it('приложение готово, выравнивание идёт: экран загрузки снимается ровно через 800 мс', () => {
        let isHoldExpired = false;
        const isReleased = (): boolean =>
            isLoaderReleased({ isAppReady: true, isAligning: true, isHoldExpired });

        scheduleLoaderHold({ isAppReady: true, isHoldExpired }, () => {
            isHoldExpired = true;
        });
        expect(isReleased()).toBe(false);

        vi.advanceTimersByTime(LOADER_HOLD_AFTER_READY_MS - 1);
        expect(isReleased()).toBe(false);

        vi.advanceTimersByTime(1);
        expect(isReleased()).toBe(true);
    });

    it('приложение ещё не готово — предел не заводится: отсчёт идёт от готовности', () => {
        const onExpire = vi.fn();

        const cancel = scheduleLoaderHold({ isAppReady: false, isHoldExpired: false }, onExpire);
        vi.advanceTimersByTime(LOADER_HOLD_AFTER_READY_MS * 10);

        expect(cancel).toBeUndefined();
        expect(vi.getTimerCount()).toBe(0);
        expect(onExpire).not.toHaveBeenCalled();
    });

    it('предел уже вышел — второй раз не заводится', () => {
        const onExpire = vi.fn();

        expect(scheduleLoaderHold({ isAppReady: true, isHoldExpired: true }, onExpire)).toBeUndefined();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('отмена (приложение перечитывают) снимает таймер', () => {
        const onExpire = vi.fn();

        const cancel = scheduleLoaderHold({ isAppReady: true, isHoldExpired: false }, onExpire);
        cancel?.();
        vi.advanceTimersByTime(LOADER_HOLD_AFTER_READY_MS * 2);

        expect(onExpire).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe('сигнал «экран загрузки снят»', () => {
    it('до снятия ожидающие копятся, по снятию выполняются по порядку', () => {
        const signal = createReleaseSignal();
        const order: string[] = [];

        signal.whenReleased(() => order.push('первый'));
        signal.whenReleased(() => order.push('второй'));
        expect(order).toEqual([]);

        signal.release();
        expect(order).toEqual(['первый', 'второй']);
    });

    it('после снятия выполняется сразу; повторное снятие ничего не запускает заново', () => {
        const signal = createReleaseSignal();
        const run = vi.fn();
        signal.whenReleased(run);

        signal.release();
        signal.release();
        expect(run).toHaveBeenCalledTimes(1);

        const late = vi.fn();
        signal.whenReleased(late);
        expect(late).toHaveBeenCalledTimes(1);
    });
});
