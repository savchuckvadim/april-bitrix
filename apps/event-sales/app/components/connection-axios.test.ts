import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { $api } from '@workspace/nest-event-sales-api';
import { LeadRequestHelper } from '@/modules/features/LeadRequestCard/lib/api/lead-request-helper';
import { FlowHelper } from '@/modules/processes/event/lib/api/flow-helper';
import { primaryBackendTarget } from '@/modules/processes/event-outbox/lib/delivery-targets';
import { OUTBOX_LEASE_TTL_MS } from '@/modules/processes/event-outbox/lib/outbox-lock';

type Adapter = Extract<
    NonNullable<typeof $api.defaults.adapter>,
    (...args: never[]) => unknown
>;
type AdapterConfig = Parameters<Adapter>[0];

const HEALTH_URL = '/api/health';
const DOMAIN = 'a.bitrix24.ru';

/**
 * Логика ожидания проверена в april-ui на подделке. Здесь — то, чего подделка
 * не покажет: настоящий axios, настоящие адреса сгенерированного клиента и то
 * подключение, которое делает `api-provider`.
 */
describe('связь с бэкендом на настоящем $api', () => {
    const originalAdapter = $api.defaults.adapter;
    let isOnline: boolean;
    let sent: AdapterConfig[];

    const adapter: Adapter = async config => {
        sent.push(config);
        if (!isOnline) {
            throw Object.assign(new Error('Network Error'), {
                isAxiosError: true,
                code: 'ERR_NETWORK',
                config,
            });
        }
        return {
            data: { resultCode: 0, data: 'ok' },
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
        };
    };
    /** Запросы приложения, без проверок живости. */
    const calls = () => sent.filter(({ url }) => url !== HEALTH_URL);
    const probes = () => sent.filter(({ url }) => url === HEALTH_URL);

    beforeAll(async () => {
        vi.stubGlobal('window', {});
        await import('./api-provider');
        vi.unstubAllGlobals();
    });

    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(Math, 'random').mockReturnValue(0);
        $api.defaults.adapter = adapter;
        isOnline = false;
        sent = [];
    });

    afterEach(async () => {
        // Источник связи общий на файл: дать ему подняться до следующего теста.
        isOnline = true;
        await vi.advanceTimersByTimeAsync(OUTBOX_LEASE_TTL_MS);
        $api.defaults.adapter = originalAdapter;
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('чтение, упавшее по сети, ждёт сервер и уходит ещё раз', async () => {
        const onResponse = vi.fn();
        void $api
            .get('/api/badges', { params: { domain: DOMAIN } })
            .then(({ status }) => onResponse(status));
        await vi.advanceTimersByTimeAsync(0);
        expect(calls()).toHaveLength(1);
        expect(onResponse).not.toHaveBeenCalled();
        expect(probes()[0]).toMatchObject({
            connectionProbe: true,
            timeout: 4000,
        });

        isOnline = true;
        // Проверка живости — раз в 3 с, запас — на паузу перед повтором.
        await vi.advanceTimersByTimeAsync(3_100);

        expect(onResponse).toHaveBeenCalledWith(200);
        expect(calls()).toHaveLength(2);
        expect(calls()[1]).toMatchObject({
            url: '/api/badges',
            method: 'get',
            connectionRetried: true,
            params: { domain: DOMAIN },
        });
    });

    it('статус операции отчёта: ошибка сразу, повтора нет', async () => {
        const onError = vi.fn();
        new FlowHelper().getFlowStatus('op-1', DOMAIN).catch(onError);
        await vi.advanceTimersByTimeAsync(0);

        expect(onError).toHaveBeenCalledWith(
            expect.objectContaining({ code: 'ERR_NETWORK' }),
        );
        // Сбой источнику сообщён: проверка живости и плашка работают.
        expect(probes()).toHaveLength(1);

        isOnline = true;
        await vi.advanceTimersByTimeAsync(OUTBOX_LEASE_TTL_MS);
        expect(calls()).toHaveLength(1);
    });

    it('обходной путь узнаёт «бэк недоступен», не тратя аренду конверта', async () => {
        const startedAt = Date.now();
        const onCheck = vi.fn();
        void primaryBackendTarget.checkStatus?.('op-1', DOMAIN).then(onCheck);
        await vi.advanceTimersByTimeAsync(0);

        expect(onCheck).toHaveBeenCalledWith({ kind: 'unavailable' });
        expect(Date.now() - startedAt).toBe(0);
    });

    it('карточка заявки: три быстрые попытки, как раньше, без ожидания', async () => {
        const onError = vi.fn();
        new LeadRequestHelper().getCard(DOMAIN, 325519).catch(onError);
        // Паузы withRetry: 400 + 800 мс.
        await vi.advanceTimersByTimeAsync(1_200);

        expect(onError).toHaveBeenCalledTimes(1);
        expect(calls()).toHaveLength(3);
    });
});
