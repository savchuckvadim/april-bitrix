/**
 * Типы модуля связи. Экземпляр axios описан СТРУКТУРНО: в монорепе стоят три
 * версии axios, и импорт любой из них сделал бы остальные несовместимыми.
 */

/**
 * `online` — всё в порядке; `restoring` — хотя бы один бэкенд не отвечает;
 * `restored` — последний лежавший бэкенд ответил, держится несколько секунд.
 */
export type ConnectionPhase = 'online' | 'restoring' | 'restored';

/** Фазы, о которых говорим пользователю. */
export type ConnectionNoticePhase = Exclude<ConnectionPhase, 'online'>;

/** Сигнал отмены запроса (AbortSignal или его аналог из axios). */
export interface ConnectionAbortSignal {
    readonly aborted: boolean;
    addEventListener?: (type: 'abort', listener: () => void) => unknown;
    removeEventListener?: (type: 'abort', listener: () => void) => unknown;
}

export interface ConnectionRequestConfig {
    url?: string;
    method?: string;
    timeout?: number;
    signal?: ConnectionAbortSignal;
    /** Проверка связи: её провал не считается новым сбоем и не повторяется. */
    connectionProbe?: boolean;
    /** Запрос уже ждал восстановления связи — второго ожидания нет. */
    connectionRetried?: boolean;
}

export interface ConnectionResponse {
    status: number;
    config?: ConnectionRequestConfig;
}

/** То, что модулю нужно от экземпляра axios. */
export interface ConnectionInstance {
    request(config: ConnectionRequestConfig): Promise<ConnectionResponse>;
    interceptors: {
        response: {
            use: (
                onFulfilled: <R extends ConnectionResponse>(response: R) => R,
                onRejected: (error: unknown) => unknown,
            ) => unknown;
        };
    };
}

/** Ошибка axios: признак `isAxiosError` ставит сама библиотека. */
export interface ConnectionError {
    isAxiosError: true;
    name?: string;
    code?: string;
    config?: ConnectionRequestConfig;
    response?: { status: number };
}

export interface TrackConnectionOptions {
    /** Имя бэкенда, своё у каждого: по нему считаем, кто сейчас лежит. */
    id: string;
    /** Ручка живости бэкенда относительно baseURL экземпляра. */
    healthPath?: string;
    /**
     * Ждать ли восстановления связи этому чтению; по умолчанию ждут все.
     * `false` — ошибка сразу, как без модуля: для запросов, у которых
     * вызывающий сам решает, что делать без бэкенда.
     */
    shouldWait?: (config: ConnectionRequestConfig) => boolean;
}
