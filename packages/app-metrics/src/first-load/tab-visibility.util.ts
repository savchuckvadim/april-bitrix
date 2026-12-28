import { FIRST_LOAD_TAB, type FirstLoadTab } from './first-load.contract';

/** Была ли вкладка в фоне за время замера. */
export interface TabWatch {
    start(): void;
    stop(): void;
    current(): FirstLoadTab;
}

/**
 * Следит за вкладкой от `start` до `stop`: хоть раз ушла в фон — «в фоне»
 * до конца замера, даже если на неё вернулись. Нет документа (сервер, старый
 * браузер) — «на экране». Уход со страницы тоже прячет вкладку, поэтому
 * замер «не дождались» берёт отметку до этого события (см. pagehide трекера).
 */
export const createTabWatch = (): TabWatch => {
    let hidden = false;
    const check = (): void => {
        if (globalThis.document?.visibilityState === 'hidden') hidden = true;
    };
    return {
        start: () => {
            check();
            globalThis.document?.addEventListener?.('visibilitychange', check);
        },
        stop: () =>
            globalThis.document?.removeEventListener?.(
                'visibilitychange',
                check,
            ),
        current: () => (hidden ? FIRST_LOAD_TAB.hidden : FIRST_LOAD_TAB.visible),
    };
};
