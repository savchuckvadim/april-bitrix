import { FIRST_LOAD_PATH, type FirstLoadReport } from './first-load.contract';

export interface FirstLoadSenderOptions {
    /** Базовый адрес бэка, который приложение уже знает. */
    baseUrl: () => string | undefined;
    /** Токен сессии портала; null — сессии нет. */
    getToken: () => string | null;
}

const ignore = (): void => {};

const supportsKeepalive = (): boolean =>
    typeof Request === 'function' && 'keepalive' in Request.prototype;

/**
 * Отправка замера, переживающая закрытие вкладки: `fetch` с keepalive →
 * `sendBeacon` (text/plain без токена: заголовок ему не задать) → обычный
 * запрос. Ответ не нужен, любые ошибки глотаются.
 */
export const createFirstLoadSender =
    ({ baseUrl, getToken }: FirstLoadSenderOptions) =>
    (report: FirstLoadReport): void => {
        try {
            const base = baseUrl();
            if (!base) return;
            const url = `${base.replace(/\/+$/, '')}${FIRST_LOAD_PATH}`;
            const body = JSON.stringify(report);
            const token = getToken();
            const request = (keepalive: boolean): void => {
                void fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body,
                    credentials: 'omit',
                    ...(keepalive ? { keepalive } : {}),
                }).catch(ignore);
            };

            const hasFetch = typeof fetch === 'function';
            if (hasFetch && supportsKeepalive()) return request(true);
            if (
                globalThis.navigator?.sendBeacon?.(
                    url,
                    new Blob([body], { type: 'text/plain' }),
                )
            ) {
                return;
            }
            if (hasFetch) request(false);
        } catch {
            // замер не важнее приложения
        }
    };
