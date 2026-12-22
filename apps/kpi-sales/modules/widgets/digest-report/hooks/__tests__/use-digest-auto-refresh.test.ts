import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Хук автообновления: по таймеру зовёт fetchDigest с `autoRefresh: true`
 * (и poll: true — без прелоадера). React-хуки подменены: node-окружение
 * без рендерера, эффекты запускаем вручную.
 */

const h = vi.hoisted(() => ({
    effects: [] as Array<() => void | (() => void)>,
    dispatch: vi.fn(),
    fetchDigest: vi.fn((options: unknown) => ({ type: 'fetch', options })),
    state: {
        digest: { date: '2026-12-22', status: 'ready' },
        app: { isPublic: false },
    },
}));

vi.mock('react', () => ({
    useEffect: (effect: () => void | (() => void)) => {
        h.effects.push(effect);
    },
    useRef: <T>(initial: T) => ({ current: initial }),
}));
vi.mock('@/modules/app/lib/hooks/redux', () => ({
    useAppDispatch: () => h.dispatch,
    useAppSelector: (select: (state: typeof h.state) => unknown) =>
        select(h.state),
}));
vi.mock('@/modules/entities/digest', () => ({
    fetchDigest: h.fetchDigest,
    isTodayIso: () => true,
}));

import {
    DIGEST_AUTO_REFRESH_MS,
    useDigestAutoRefresh,
} from '../use-digest-auto-refresh';

describe('useDigestAutoRefresh', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        h.effects.length = 0;
        h.dispatch.mockClear();
        h.fetchDigest.mockClear();
        vi.stubGlobal('document', {
            visibilityState: 'visible',
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('по таймеру шлёт fetchDigest с autoRefresh: true', () => {
        useDigestAutoRefresh();
        // второй эффект — таймер и слушатель видимости
        h.effects[1]?.();

        vi.advanceTimersByTime(DIGEST_AUTO_REFRESH_MS);

        expect(h.fetchDigest).toHaveBeenCalledTimes(1);
        expect(h.fetchDigest).toHaveBeenCalledWith({
            poll: true,
            autoRefresh: true,
        });
    });

    it('скрытая вкладка не обновляется', () => {
        useDigestAutoRefresh();
        h.effects[1]?.();
        vi.stubGlobal('document', {
            visibilityState: 'hidden',
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        });

        vi.advanceTimersByTime(DIGEST_AUTO_REFRESH_MS);

        expect(h.fetchDigest).not.toHaveBeenCalled();
    });
});
