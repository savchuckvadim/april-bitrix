import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Замер — только вход из фрейма в боевой сборке; конец — решение входа. */

const tracker = vi.hoisted(() => ({
    start: vi.fn(),
    setPage: vi.fn(),
    mark: vi.fn(),
    shown: vi.fn(),
    failed: vi.fn(),
}));

vi.mock('@workspace/app-metrics', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/app-metrics')>()),
    createFirstLoadTracker: () => tracker,
}));

import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { reportEntryTarget } from '../entry-shown';
import { startFirstLoad } from '../first-load';

const open = (pathname: string, env = 'production') => {
    vi.stubEnv('NODE_ENV', env);
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/konstructor');
    vi.stubGlobal('location', { pathname });
    startFirstLoad();
};

describe('замер конструктора', () => {
    beforeEach(() => vi.clearAllMocks());
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it.each(['/konstructor', '/konstructor/'])('%s — меряем', pathname => {
        open(pathname);
        expect(tracker.start).toHaveBeenCalledTimes(1);
    });

    it.each(['/konstructor/invoices', '/konstructor/p/token'])(
        '%s — не меряем',
        pathname => {
            open(pathname);
            expect(tracker.start).not.toHaveBeenCalled();
        },
    );

    it('в разработке не меряем', () => {
        open('/konstructor', 'development');
        expect(tracker.start).not.toHaveBeenCalled();
    });

    it('wait — ждём', () => {
        reportEntryTarget('wait');
        expect(tracker.shown).not.toHaveBeenCalled();
        expect(tracker.failed).not.toHaveBeenCalled();
    });

    it('экран входа — показан', () => {
        reportEntryTarget(ROUTE_KONSTRUCTOR.VARIANTS);
        expect(tracker.setPage).toHaveBeenCalledWith('variants');
        expect(tracker.mark).toHaveBeenCalledWith('entry-shown');
        expect(tracker.shown).toHaveBeenCalledWith({
            delivery: 'none',
            source: 'server',
        });
    });

    it('каталог не загрузился — ошибка', () => {
        reportEntryTarget('catalog-failed');
        expect(tracker.setPage).toHaveBeenCalledWith('catalog-failed');
        expect(tracker.failed).toHaveBeenCalledTimes(1);
    });
});
