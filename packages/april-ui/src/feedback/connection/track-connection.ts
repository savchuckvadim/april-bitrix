import { waitUnlessAborted } from './abortable-wait.util';
import { isConnectionError, isTimeoutError } from './connection-error.util';
import { ConnectionSource } from './connection-source';
import {
    CONNECTION_HEALTH_PATH,
    CONNECTION_PROBE_TIMEOUT_MS,
    CONNECTION_RETRY_JITTER_MS,
} from './connection.const';
import { connectionStore } from './connection.store';
import type {
    ConnectionError,
    ConnectionInstance,
    ConnectionRequestConfig,
    ConnectionResponse,
    TrackConnectionOptions,
} from './connection.types';

const sources = new Map<string, ConnectionSource>();
let trackedInstances = new WeakSet<ConnectionInstance>();

const probeHealth = async (
    instance: ConnectionInstance,
    healthPath: string,
): Promise<boolean> => {
    try {
        const response = await instance.request({
            url: healthPath,
            method: 'GET',
            timeout: CONNECTION_PROBE_TIMEOUT_MS,
            connectionProbe: true,
        });
        return response.status === 200;
    } catch {
        return false;
    }
};

const getSource = (
    id: string,
    probe: () => Promise<boolean>,
): ConnectionSource => {
    const existing = sources.get(id);
    if (existing) return existing;
    const source = new ConnectionSource(id, probe);
    sources.set(id, source);
    return source;
};

interface TrackedConnection {
    instance: ConnectionInstance;
    source: ConnectionSource;
    shouldWait: NonNullable<TrackConnectionOptions['shouldWait']>;
}

const isReadRequest = ({ method = 'GET' }: ConnectionRequestConfig): boolean =>
    ['GET', 'HEAD'].includes(method.toUpperCase());

/**
 * Ждать и повторять можно только чтение, которое до бэкенда не дошло: запись
 * могла выполниться до обрыва, а после таймаута и 504 повтор множил бы
 * нагрузку на перегруженный сервер. Последнее слово — за приложением.
 */
const canRepeat = (
    error: ConnectionError,
    config: ConnectionRequestConfig,
    shouldWait: TrackedConnection['shouldWait'],
): boolean =>
    !config.connectionRetried &&
    isReadRequest(config) &&
    !isTimeoutError(error) &&
    shouldWait(config);

/**
 * Чтение ждёт бэкенд и уходит ещё раз — один. Ждать нельзя или не дождалось —
 * вызывающий получает ИСХОДНУЮ ошибку, как без этого модуля.
 */
const retryWhenRestored = async (
    error: unknown,
    { instance, source, shouldWait }: TrackedConnection,
): Promise<ConnectionResponse> => {
    if (!isConnectionError(error) || error.config?.connectionProbe) throw error;
    source.reportFailure();

    const { config } = error;
    if (!config || !canRepeat(error, config, shouldWait)) throw error;
    // Пометка на самом конфиге: ошибка может пройти перехватчики ещё раз
    // (повтор запроса после 401), и ждать второй минуты не нужно.
    config.connectionRetried = true;

    const canRetry =
        (await source.waitUntilUp(config.signal)) &&
        (await waitUnlessAborted(
            Math.random() * CONNECTION_RETRY_JITTER_MS,
            config.signal,
        ));
    if (!canRetry) throw error;

    return instance.request(config);
};

/**
 * Следить за связью с бэкендом, на который ходит этот экземпляр axios.
 *
 * Запрос не дошёл — проверяем ручку живости: ответила — сбой был разовым,
 * пользователь ничего не видит; молчит — фаза `restoring` до первого ответа.
 * Чтения, упавшие по сети, с 502 или 503, всё это время ждут и повторяются
 * сами. Записи, таймауты, 504 и чтения, которым приложение запретило ждать
 * (`shouldWait`), падают сразу.
 *
 * Вызывать там, где приложение задаёт baseURL. На сервере и при повторном
 * вызове с тем же экземпляром ничего не делает.
 */
export const trackConnection = (
    instance: ConnectionInstance,
    {
        id,
        healthPath = CONNECTION_HEALTH_PATH,
        shouldWait = () => true,
    }: TrackConnectionOptions,
): void => {
    if (typeof window === 'undefined' || trackedInstances.has(instance)) return;
    trackedInstances.add(instance);

    const source = getSource(id, () => probeHealth(instance, healthPath));

    instance.interceptors.response.use(
        response => {
            if (!response.config?.connectionProbe) source.reportSuccess();
            return response;
        },
        error => retryWhenRestored(error, { instance, source, shouldWait }),
    );
};

/** Только для тестов: забыть экземпляры и источники, снять таймеры. */
export const resetConnectionTracking = (): void => {
    sources.forEach(source => source.dispose());
    sources.clear();
    trackedInstances = new WeakSet();
    connectionStore.reset();
};
