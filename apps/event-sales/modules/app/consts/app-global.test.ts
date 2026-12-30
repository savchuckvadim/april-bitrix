import { afterEach, describe, expect, it, vi } from 'vitest';

const load = async () => {
    vi.resetModules();
    return import('./app-global');
};

describe('тестовый портал', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    it('в рабочей сборке его нет', async () => {
        vi.stubEnv('NODE_ENV', 'production');

        expect((await load()).TESTING_DOMAIN).toBe('');
    });

    it('при разработке он есть', async () => {
        vi.stubEnv('NODE_ENV', 'development');

        expect((await load()).TESTING_DOMAIN).toMatch(/\.bitrix24\.ru$/);
    });
});
