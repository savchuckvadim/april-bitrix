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

/** Сигнал «экран загрузки снят»: у каждого теста свой, порядок тестов на итог не влияет. */
const loader = vi.hoisted(() => ({
    signal: null as null | { release(): void; whenReleased(run: () => void): void },
}));

vi.mock('../../loader-gate/loader-release', async importOriginal => ({
    ...(await importOriginal<typeof import('../../loader-gate/loader-release')>()),
    bootLoaderRelease: {
        release: () => loader.signal?.release(),
        whenReleased: (run: () => void) => loader.signal?.whenReleased(run),
    },
}));

import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { bootLoaderRelease, createReleaseSignal } from '../../loader-gate/loader-release';
import { reportEntryTarget } from '../entry-shown';
import { startFirstLoad } from '../first-load';

const open = (pathname: string, env = 'production') => {
    vi.stubEnv('NODE_ENV', env);
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/konstructor');
    vi.stubGlobal('location', { pathname });
    startFirstLoad();
};

describe('замер конструктора', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        loader.signal = createReleaseSignal();
    });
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

    it('экран входа решён под экраном загрузки — отметка показа ждёт, пока его снимут', () => {
        reportEntryTarget(ROUTE_KONSTRUCTOR.VARIANTS);
        expect(tracker.setPage).toHaveBeenCalledWith('variants');
        expect(tracker.mark).not.toHaveBeenCalled();
        expect(tracker.shown).not.toHaveBeenCalled();

        bootLoaderRelease.release();
        expect(tracker.mark).toHaveBeenCalledWith('entry-shown');
        expect(tracker.shown).toHaveBeenCalledTimes(1);
        expect(tracker.shown).toHaveBeenCalledWith({
            delivery: 'none',
            source: 'server',
        });
    });

    it('экран загрузки уже снят — экран входа показан сразу', () => {
        bootLoaderRelease.release();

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
