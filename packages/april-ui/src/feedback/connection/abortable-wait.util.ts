import type { ConnectionAbortSignal } from './connection.types';

/**
 * Пауза, которую обрывает отмена запроса. `true` — дождались, `false` —
 * запрос за это время отменили.
 */
export const waitUnlessAborted = (
    ms: number,
    signal?: ConnectionAbortSignal,
): Promise<boolean> => {
    if (signal?.aborted) return Promise.resolve(false);

    return new Promise(resolve => {
        const finish = (isCompleted: boolean): void => {
            clearTimeout(timer);
            signal?.removeEventListener?.('abort', onAbort);
            resolve(isCompleted);
        };
        const onAbort = (): void => finish(false);
        const timer = setTimeout(() => finish(true), ms);
        signal?.addEventListener?.('abort', onAbort);
    });
};
