import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Хук подвкладки презентаций: открытая «Презентации»/«Продажи» отмечается
 * в сторе (запросы с now), отложенные на экране — догружаются. React-хуки
 * подменены: node-окружение без рендерера, эффекты запускаем вручную.
 */

const h = vi.hoisted(() => ({
    effects: [] as Array<() => void | (() => void)>,
    dispatch: vi.fn(),
    needed: false,
    state: { digest: { date: '2026-12-23' } },
}));

vi.mock('react', () => ({
    useEffect: (effect: () => void | (() => void)) => {
        h.effects.push(effect);
    },
}));
vi.mock('@/modules/app/lib/hooks/redux', () => ({
    useAppDispatch: () => h.dispatch,
    useAppSelector: (select: (state: typeof h.state) => unknown) => select(h.state),
}));
vi.mock('@/modules/entities/digest', () => ({
    DIGEST_PRESENTATIONS_SECTION_STATUS: { pending: 'pending', failed: 'failed', deferred: 'deferred' },
    DIGEST_SECTION_STATUS: { pending: 'pending', failed: 'failed' },
    digestActions: {
        presentationsTabChanged: (open: boolean) => ({ type: 'tab', payload: open }),
    },
    needsDigestPresentations: () => h.needed,
    requestDigestPresentations: () => ({ type: 'request' }),
}));

import { useDigestPresentationsDemand } from '../use-digest-presentations-demand';

const runEffects = () => {
    for (const effect of h.effects) effect();
};

describe('useDigestPresentationsDemand', () => {
    beforeEach(() => {
        h.effects.length = 0;
        h.dispatch.mockClear();
        h.needed = false;
    });

    it.each(['presentations', 'sales'] as const)('«%s» открыта — отмечается в сторе', tab => {
        useDigestPresentationsDemand(tab);
        runEffects();
        expect(h.dispatch).toHaveBeenCalledWith({ type: 'tab', payload: true });
        expect(h.dispatch).not.toHaveBeenCalledWith({ type: 'request' });
    });

    it.each(['hours', 'employees', 'rating', 'plan', 'feed'] as const)(
        '«%s» — презентации не нужны',
        tab => {
            useDigestPresentationsDemand(tab);
            runEffects();
            expect(h.dispatch).toHaveBeenCalledWith({ type: 'tab', payload: false });
        },
    );

    it('на экране отложенные, вкладка открыта — догрузка', () => {
        h.needed = true;
        useDigestPresentationsDemand('presentations');
        runEffects();
        expect(h.dispatch).toHaveBeenCalledWith({ type: 'request' });
    });
});
