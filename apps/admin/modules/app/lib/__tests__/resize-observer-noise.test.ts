import { describe, expect, it } from 'vitest';
import { isResizeObserverNoise } from '../resize-observer-noise';

describe('isResizeObserverNoise', () => {
    it('узнаёт оба варианта сообщения без объекта error', () => {
        expect(
            isResizeObserverNoise({
                error: null,
                message:
                    'ResizeObserver loop completed with undelivered notifications.',
            }),
        ).toBe(true);
        expect(
            isResizeObserverNoise({
                error: undefined,
                message: 'ResizeObserver loop limit exceeded',
            }),
        ).toBe(true);
    });

    it('пропускает настоящие ошибки', () => {
        expect(
            isResizeObserverNoise({
                error: new Error('ResizeObserver loop completed with undelivered notifications.'),
                message: 'ResizeObserver loop completed with undelivered notifications.',
            }),
        ).toBe(false);
        expect(
            isResizeObserverNoise({ error: null, message: 'Cannot read properties of undefined' }),
        ).toBe(false);
        expect(isResizeObserverNoise({ error: null, message: '' })).toBe(false);
    });
});
