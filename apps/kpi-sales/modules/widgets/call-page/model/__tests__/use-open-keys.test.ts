import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useOpenKeys } from '../use-open-keys';

/*
 * Хук раскрытия разделов. Среды с DOM в приложении нет, поэтому React здесь
 * подменён самым простым хранилищем состояния одного компонента: useState
 * помнит значение между вызовами (как между рендерами), useCallback отдаёт
 * функцию как есть. Этого хватает, чтобы проверить сам хук.
 */

const state = vi.hoisted(() => ({ value: undefined as unknown, ready: false }));

vi.mock('react', async importOriginal => {
    const actual = await importOriginal<typeof import('react')>();
    return {
        ...actual,
        useState: (initial: unknown) => {
            if (!state.ready) {
                state.value = typeof initial === 'function' ? (initial as () => unknown)() : initial;
                state.ready = true;
            }
            const setValue = (update: unknown) => {
                state.value =
                    typeof update === 'function'
                        ? (update as (previous: unknown) => unknown)(state.value)
                        : update;
            };
            return [state.value, setValue];
        },
        useCallback: <T>(callback: T): T => callback,
    };
});

beforeEach(() => {
    state.value = undefined;
    state.ready = false;
});

/** «Рендер» компонента с хуком: React подменён выше, поэтому хук можно вызвать из теста. */
const render = useOpenKeys;

describe('useOpenKeys — раскрытые разделы', () => {
    it('сначала раскрыто начальное, оно берётся один раз', () => {
        const first = render(['min']);
        expect(first.isOpen('min')).toBe(true);
        expect(first.isOpen('max')).toBe(false);
        const next = render(['max']);
        expect(next.isOpen('min')).toBe(true);
        expect(next.isOpen('max')).toBe(false);
    });

    it('нажатие раскрывает свёрнутый раздел и сворачивает раскрытый', () => {
        render(['min']).toggle('max');
        const afterOpen = render(['min']);
        expect(afterOpen.isOpen('max')).toBe(true);
        expect(afterOpen.isOpen('min')).toBe(true);
        afterOpen.toggle('min');
        expect(render(['min']).isOpen('min')).toBe(false);
    });

    it('без начального — всё свёрнуто', () => {
        expect(render().isOpen('group:needs')).toBe(false);
    });
});
