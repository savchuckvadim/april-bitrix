import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toOrigin } from '../api-origin.util';
import { prefetchChunk } from '../prefetch-chunk.util';
import { runWhenIdle, type IdleScope } from '../run-when-idle.util';

describe('toOrigin — адрес API для preconnect', () => {
    it('отдаёт origin без пути и слэша', () => {
        expect(toOrigin('https://api.kpi-report-sales.ru/')).toBe(
            'https://api.kpi-report-sales.ru',
        );
        expect(toOrigin('http://localhost:3000/api')).toBe(
            'http://localhost:3000',
        );
    });

    it('пустой, битый или не http адрес — подсказки нет', () => {
        expect(toOrigin('')).toBeNull();
        expect(toOrigin(undefined)).toBeNull();
        expect(toOrigin('не адрес')).toBeNull();
        expect(toOrigin('ws://api.kpi.ru')).toBeNull();
    });
});

describe('runWhenIdle — необязательная задача в простое', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('есть requestIdleCallback — задача ждёт простоя с предельным сроком', () => {
        let idle: (() => void) | undefined;
        const scope: IdleScope = {
            requestIdleCallback: vi.fn((callback: () => void) => {
                idle = callback;
                return 1;
            }),
        };
        const task = vi.fn();

        runWhenIdle(task, 500, scope);

        expect(task).not.toHaveBeenCalled();
        expect(scope.requestIdleCallback).toHaveBeenCalledWith(
            expect.any(Function),
            { timeout: 500 },
        );
        idle?.();
        expect(task).toHaveBeenCalledTimes(1);
    });

    it('старый браузер без requestIdleCallback — следующим тиком', () => {
        const task = vi.fn();

        runWhenIdle(task, 500, {});

        expect(task).not.toHaveBeenCalled();
        vi.runAllTimers();
        expect(task).toHaveBeenCalledTimes(1);
    });

    it('ошибка задачи наружу не выходит', () => {
        runWhenIdle(
            () => {
                throw new Error('сломалось');
            },
            500,
            {},
        );

        expect(() => vi.runAllTimers()).not.toThrow();
    });
});

describe('prefetchChunk — код заранее', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('на сервере ничего не грузит', () => {
        const load = vi.fn(() => Promise.resolve());

        prefetchChunk(load);

        expect(load).not.toHaveBeenCalled();
    });

    it('в браузере грузит сразу, неудача не всплывает', async () => {
        vi.stubGlobal('window', {});
        const load = vi.fn(() => Promise.reject(new Error('сеть')));

        prefetchChunk(load);

        expect(load).toHaveBeenCalledTimes(1);
        // Отклонённый промис обработан внутри — тест не падает от unhandled.
        await Promise.resolve();
    });
});
