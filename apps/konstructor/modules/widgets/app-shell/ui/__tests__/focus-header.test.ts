import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTE_KONSTRUCTOR, type FlowRoute } from '@/modules/shared/lib/routing';
import { FocusHeader } from '../FocusHeader';

const { gate } = vi.hoisted(() => ({ gate: { lockedSteps: [] as string[], reason: null as string | null } }));

vi.mock('next/navigation', () => ({
    usePathname: () => '/complect',
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('@/modules/app', () => ({ useAppSelector: () => ({ key: 'main' }) }));
vi.mock('@/modules/features/build-errors', () => ({ useBuildErrorGate: () => gate }));
vi.mock('../../hooks/use-app-shell', () => ({
    useAppShell: () => ({ toHome: vi.fn(), frameExpand: { isAvailable: false, isBusy: false, run: vi.fn() } }),
}));
vi.mock('@/modules/features/flow-summary', async () => ({
    FlowFocusNav: (await import('@/modules/features/flow-summary/ui/FlowFocusNav')).FlowFocusNav,
}));

/** Узкая полоса вкладки карточки стоит вне рамки шагов: замок «не пропускать» она берёт сама. */
const nextButton = (): string => {
    const html = renderToStaticMarkup(createElement(FocusHeader));
    return /<button[^>]*>(?:(?!<\/button>).)*Далее: (?:(?!<\/button>).)*<\/button>/.exec(html)?.[0] ?? '';
};

describe('«Далее» в узкой полосе', () => {
    beforeEach(() => {
        gate.lockedSteps = [];
        gate.reason = null;
    });

    it('ошибок нет: открыто', () => {
        expect(nextButton()).toContain('Далее: Цены');
        expect(nextButton()).not.toMatch(/\sdisabled(=|\s|>)/);
    });

    it('ошибка в наполнении при «не пропускать»: закрыто', () => {
        gate.lockedSteps = [ROUTE_KONSTRUCTOR.PRICES, ROUTE_KONSTRUCTOR.DOCUMENT] satisfies FlowRoute[];
        gate.reason = 'Исправьте ошибки в составе, чтобы идти дальше';
        expect(nextButton()).toMatch(/\sdisabled(=|\s|>)/);
    });
});
