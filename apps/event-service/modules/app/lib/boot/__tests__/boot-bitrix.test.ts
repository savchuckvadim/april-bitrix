import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TESTING_DOMAIN, TESTING_PLACEMENT } from '../../../consts/app-global';
import { bootBitrix } from '../boot-bitrix';

const start = vi.hoisted(() => vi.fn());

vi.mock('@workspace/bitrix', () => ({
    Bitrix: { start },
    isDetailTabPlacement: (place?: string) => place === 'CRM_DEAL_DETAIL_TAB',
}));

const DEAL_TAB = { placement: 'CRM_DEAL_DETAIL_TAB', options: { ID: 5 } };

/** Что отдаёт связь с Битриксом: во фрейме — настоящее, вне — запасное. */
const openedIn = (frame: { user?: { ID: number } } | null) =>
    start.mockImplementation(async (domain: string, user: unknown) => ({
        api: {
            getInitializedData: () =>
                frame
                    ? { inFrame: true, domain: 'test.example.com', ...frame }
                    : { inFrame: false, domain, user },
            getPlacement: () => (frame ? DEAL_TAB : null),
        },
    }));

describe('bootBitrix', () => {
    beforeEach(() => {
        vi.stubEnv('NODE_ENV', 'production');
    });
    afterEach(() => {
        vi.unstubAllEnvs();
        start.mockReset();
    });

    it('во фрейме — портал, сотрудник и место из Битрикса', async () => {
        openedIn({ user: { ID: 7 } });

        expect(await bootBitrix()).toEqual({
            domain: 'test.example.com',
            user: { ID: 7 },
            placement: DEAL_TAB,
            isDetailTab: true,
        });
    });

    it('Битрикс не отдал сотрудника — чужого не подставляем', async () => {
        openedIn({});

        expect((await bootBitrix())?.user).toBeNull();
    });

    it('рабочая сборка вне Битрикса не запускается', async () => {
        openedIn(null);

        expect(await bootBitrix()).toBeNull();
    });

    it('при разработке вне Битрикса — тестовые портал и место', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        openedIn(null);

        expect(await bootBitrix()).toMatchObject({
            domain: TESTING_DOMAIN,
            placement: TESTING_PLACEMENT,
        });
    });
});
