import { describe, expect, it, vi } from 'vitest';
import { isLoaderReleased, LOADER_HOLD_AFTER_READY_MS } from '../loader-gate.util';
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
