import { runWhenIdle } from './run-when-idle.util';

export interface PrefetchChunkOptions {
    /** Не срочно: подгрузить, когда браузер свободен (код вкладки «на потом»). */
    whenIdle?: boolean;
}

/**
 * Заранее подгрузить ленивый кусок кода (`() => import(...)`), пока
 * приложение ждёт сессию, структуру и цифры: к моменту показа он уже в
 * кэше браузера, и экран не ждёт загрузки скрипта после данных.
 *
 * Тот же `import()`, что и у next/dynamic, — сборщик отдаёт один и тот же
 * кусок, дважды он не грузится. На сервере ничего не делает. Неудача молча
 * проглатывается: при показе загрузка повторится сама.
 */
export const prefetchChunk = (
    load: () => Promise<unknown>,
    options: PrefetchChunkOptions = {},
): void => {
    if (typeof window === 'undefined') return;
    const run = () => {
        load().catch(() => undefined);
    };
    if (options.whenIdle) {
        runWhenIdle(run);
        return;
    }
    run();
};
