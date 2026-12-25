import { CONNECTION_HEALTH_PATH } from '../connection.const';
import type {
    ConnectionAbortSignal,
    ConnectionInstance,
    ConnectionRequestConfig,
    ConnectionResponse,
} from '../connection.types';

type Respond = (config: ConnectionRequestConfig) => ConnectionResponse;
type OnFulfilled = Parameters<
    ConnectionInstance['interceptors']['response']['use']
>[0];
type OnRejected = Parameters<
    ConnectionInstance['interceptors']['response']['use']
>[1];

/** Ошибка в том виде, в каком её отдаёт axios. */
export const requestError = (
    config: ConnectionRequestConfig,
    details: { status?: number; code?: string; name?: string } = {},
): Error =>
    Object.assign(new Error('request failed'), {
        isAxiosError: true,
        config,
        code: details.code,
        ...(details.name ? { name: details.name } : {}),
        ...(details.status ? { response: { status: details.status } } : {}),
    });

export const ok: Respond = () => ({ status: 200 });

/** Сервер не отвечает вовсе. */
export const offline: Respond = config => {
    throw requestError(config, { code: 'ERR_NETWORK' });
};

export const failWith =
    (status: number): Respond =>
    config => {
        throw requestError(config, { status });
    };

/** Сигнал отмены, у которого видно, кто на него ещё подписан. */
export const createAbortSignal = () => {
    const listeners = new Set<() => void>();
    let aborted = false;
    const signal: ConnectionAbortSignal = {
        get aborted() {
            return aborted;
        },
        addEventListener: (_, listener) => listeners.add(listener),
        removeEventListener: (_, listener) => listeners.delete(listener),
    };
    const abort = (): void => {
        aborted = true;
        [...listeners].forEach(listener => listener());
    };
    return { signal, abort, listeners };
};

/**
 * Подделка экземпляра axios: перехватчики ответа и копия конфига на каждый
 * запрос — как у настоящего. Ручка живости и остальные ручки отвечают
 * раздельно: их поведение тесты меняют по ходу.
 */
export class FakeInstance implements ConnectionInstance {
    health: Respond = ok;
    api: Respond = ok;
    readonly probes: ConnectionRequestConfig[] = [];
    readonly calls: ConnectionRequestConfig[] = [];
    interceptorCount = 0;

    private onFulfilled: OnFulfilled = response => response;
    private onRejected: OnRejected = error => Promise.reject(error);

    constructor(private readonly healthPath = CONNECTION_HEALTH_PATH) {}

    readonly interceptors = {
        response: {
            use: (onFulfilled: OnFulfilled, onRejected: OnRejected) => {
                this.interceptorCount += 1;
                this.onFulfilled = onFulfilled;
                this.onRejected = onRejected;
            },
        },
    };

    async request(
        config: ConnectionRequestConfig,
    ): Promise<ConnectionResponse> {
        const sent = { ...config };
        const isHealth = sent.url === this.healthPath;
        (isHealth ? this.probes : this.calls).push(sent);

        let response: ConnectionResponse;
        try {
            const respond = isHealth ? this.health : this.api;
            response = { ...respond(sent), config: sent };
        } catch (error) {
            return (await this.onRejected(error)) as ConnectionResponse;
        }
        return this.onFulfilled(response);
    }
}
