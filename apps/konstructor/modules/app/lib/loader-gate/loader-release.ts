/**
 * Сигнал «экран загрузки снят». Замер первой загрузки ставит отметку показа
 * по нему: вход может решить, что показать, пока экран загрузки ещё висит
 * (идёт выравнивание вкладки карточки), и отметка под ним была бы раньше
 * правды.
 */
export interface ReleaseSignal {
    /** Экран загрузки снят: выполнить всё, что ждало. Повторный вызов — ничего. */
    release(): void;
    /** Выполнить сразу, если экран загрузки уже снят, иначе — когда снимут. */
    whenReleased(run: () => void): void;
}

export const createReleaseSignal = (): ReleaseSignal => {
    let released = false;
    let waiting: Array<() => void> = [];

    return {
        release: () => {
            if (released) return;
            released = true;
            const queue = waiting;
            waiting = [];
            queue.forEach(run => run());
        },
        whenReleased: run => {
            if (released) run();
            else waiting.push(run);
        },
    };
};

/** Экран загрузки приложения во фрейме: один на страницу. */
export const bootLoaderRelease = createReleaseSignal();
