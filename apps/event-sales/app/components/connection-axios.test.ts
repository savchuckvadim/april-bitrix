import { afterEach, describe, expect, it, vi } from 'vitest';
import { trackConnection } from '@workspace/april-ui/feedback';
import { $api } from '@workspace/nest-event-sales-api';

type Adapter = Extract<
    NonNullable<typeof $api.defaults.adapter>,
    (...args: never[]) => unknown
>;
type AdapterConfig = Parameters<Adapter>[0];

/**
 * Логика ожидания проверена в april-ui на подделке. Здесь — то, чего подделка
 * не покажет: настоящий axios сохраняет пометки модуля в конфиге запроса
 * (без них повтор ушёл бы по кругу) и повтор проходит через него целиком.
 */
describe('trackConnection на настоящем $api', () => {
    const originalAdapter = $api.defaults.adapter;

    afterEach(() => {
        $api.defaults.adapter = originalAdapter;
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('чтение, упавшее по сети, проверяет живость и уходит ещё раз', async () => {
        vi.stubGlobal('window', {});
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const sent: AdapterConfig[] = [];
        const adapter: Adapter = async config => {
            sent.push(config);
            if (sent.length === 1) {
                throw Object.assign(new Error('Network Error'), {
                    isAxiosError: true,
                    code: 'ERR_NETWORK',
                    config,
                });
            }
            return {
                data: 'ok',
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            };
        };
        $api.defaults.adapter = adapter;
        trackConnection($api, { id: 'event-sales' });

        const response = await $api.get('/api/badges', {
            params: { domain: 'test' },
        });

        expect(response.data).toBe('ok');
        expect(sent.map(({ url, method }) => [method, url])).toEqual([
            ['get', '/api/badges'],
            ['get', '/api/health'],
            ['get', '/api/badges'],
        ]);
        expect(sent[1]).toMatchObject({ connectionProbe: true, timeout: 4000 });
        expect(sent[2]).toMatchObject({
            connectionRetried: true,
            params: { domain: 'test' },
        });
    });
});
