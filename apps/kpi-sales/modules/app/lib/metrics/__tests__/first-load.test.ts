import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Замер шлётся только с открытия отчёта в боевой сборке. */

const { start, setPage } = vi.hoisted(() => ({
    start: vi.fn(),
    setPage: vi.fn(),
}));

vi.mock('@workspace/app-metrics', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/app-metrics')>()),
    createFirstLoadTracker: () => ({ start, setPage }),
}));

import { startFirstLoad } from '../first-load';

const open = (pathname: string, env = 'production') => {
    vi.stubEnv('NODE_ENV', env);
    vi.stubGlobal('location', { pathname });
    startFirstLoad();
};

describe('startFirstLoad (kpi-sales)', () => {
    beforeEach(() => vi.clearAllMocks());
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it.each([
        '/',
        '/report',
        '/report/',
        // Боевой адрес внутри портала: приставку срезает только nginx.
        '/kpi-sales/report',
        '/kpi-sales/report/',
        '/kpi-sales/',
    ])('%s — меряем', pathname => {
        open(pathname);
        expect(start).toHaveBeenCalledTimes(1);
        expect(setPage).toHaveBeenCalledWith('all');
    });

    it.each([
        '/share/token',
        '/call/token',
        '/calls',
        '/settings',
        '/report/user',
        '/install',
        '/kpi-sales/calls',
        '/kpi-sales/report/user',
        '/kpi-sales/share/token',
        '/kpi-sales-old/report',
    ])('%s — не меряем', pathname => {
        open(pathname);
        expect(start).not.toHaveBeenCalled();
    });

    it('в разработке не меряем', () => {
        open('/report', 'development');
        expect(start).not.toHaveBeenCalled();
    });
});
