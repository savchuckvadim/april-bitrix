/** Сколько ждать простоя, прежде чем выполнить задачу всё равно, мс. */
export const IDLE_TIMEOUT_MS = 2_000;

/** Где искать планировщик простоя — окно браузера (подменяется в тестах). */
export interface IdleScope {
    requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
    ) => number;
}

const runSafely = (task: () => void): void => {
    try {
        task();
    } catch (error) {
        console.warn('[idle] фоновая задача упала', error);
    }
};

/**
 * Выполнить необязательную задачу, когда браузер свободен (requestIdleCallback),
 * но не позже timeoutMs. Браузер без requestIdleCallback (старый Safari и
 * Chrome) — просто следующим тиком. Ошибка задачи наружу не выходит: ради
 * необязательного (запись снимка, подгрузка кода) экран не роняем.
 */
export const runWhenIdle = (
    task: () => void,
    timeoutMs: number = IDLE_TIMEOUT_MS,
    scope: IdleScope = globalThis as IdleScope,
): void => {
    const schedule = scope.requestIdleCallback;
    if (typeof schedule === 'function') {
        schedule.call(scope, () => runSafely(task), { timeout: timeoutMs });
        return;
    }
    setTimeout(() => runSafely(task), 0);
};
