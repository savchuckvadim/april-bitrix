import {
    FIRST_LOAD_DELIVERY,
    FIRST_LOAD_PAGE,
    FIRST_LOAD_RESULT,
    FIRST_LOAD_SOURCE,
    FIRST_LOAD_STAGE,
    type FirstLoadDelivery,
    type FirstLoadFront,
    type FirstLoadPage,
    type FirstLoadReport,
    type FirstLoadResult,
    type FirstLoadSource,
    type FirstLoadStage,
} from './first-load.contract';
import {
    createClock,
    readDocumentMs,
    type FirstLoadClock,
} from './navigation-timing.util';
import { createTabWatch } from './tab-visibility.util';

/** Дольше цифр не ждём — «не дождались». */
export const FIRST_LOAD_WATCHDOG_MS = 180_000;

export interface FirstLoadTrackerOptions {
    front: FirstLoadFront;
    /** Способ отправки даёт приложение (см. createFirstLoadSender). */
    send: (report: FirstLoadReport) => unknown;
    clock?: FirstLoadClock;
}

export interface FirstLoadShown {
    delivery: FirstLoadDelivery;
    source: FirstLoadSource;
}

export interface FirstLoadTracker {
    /** Начать замер: уход со страницы и сторож. Повторный вызов — ничего. */
    start(): void;
    /** Экран, к которому относится замер. */
    setPage(page: FirstLoadPage): void;
    /** Отметить стадию; повторная отметка не двигает первую. */
    mark(stage: FirstLoadStage): void;
    /** Цифры на экране — отправить замер. */
    shown(details: FirstLoadShown): void;
    /** Цифр не будет из-за ошибки — отправить замер. */
    failed(): void;
    /** Замер не нужен (приложение открыто не там) — ничего не отправлять. */
    cancel(): void;
}

const toSeconds = (ms: number): number => Math.round(Math.max(ms, 0) / 10) / 100;

const ignore = (): void => {};

/** Ошибка замера никогда не доходит до приложения. */
const safely = (run: () => void): void => {
    try {
        run();
    } catch {
        // замер не важнее приложения
    }
};

/**
 * Один замер на документ: до `start` и после отправки (или отмены) все
 * вызовы ничего не делают.
 */
export const createFirstLoadTracker = ({
    front,
    send,
    clock = createClock(),
}: FirstLoadTrackerOptions): FirstLoadTracker => {
    let state: 'idle' | 'running' | 'done' = 'idle';
    let page: FirstLoadPage = FIRST_LOAD_PAGE.other;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    const marks = new Map<FirstLoadStage, number>();
    const tab = createTabWatch();

    const release = (): void => {
        state = 'done';
        if (watchdog !== null) clearTimeout(watchdog);
        safely(() => globalThis.removeEventListener?.('pagehide', abandon));
        safely(tab.stop);
    };

    const report = (
        result: FirstLoadResult,
        { delivery, source }: FirstLoadShown,
    ): void => {
        if (state !== 'running') return;
        safely(release);
        safely(() => {
            const now = clock();
            const documentMs = readDocumentMs();
            const stages = [...marks];
            if (documentMs !== null) {
                stages.unshift([FIRST_LOAD_STAGE.document, documentMs]);
            }
            const sent = send({
                front,
                page,
                result,
                delivery,
                source,
                tab: tab.current(),
                seconds: toSeconds(now),
                stages: stages.map(([stage, ms]) => ({
                    stage,
                    seconds: toSeconds(ms),
                })),
            });
            if (sent instanceof Promise) sent.catch(ignore);
        });
    };

    const nothing: FirstLoadShown = {
        delivery: FIRST_LOAD_DELIVERY.none,
        source: FIRST_LOAD_SOURCE.none,
    };

    function abandon(): void {
        report(FIRST_LOAD_RESULT.abandoned, nothing);
    }

    const mark = (stage: FirstLoadStage): void =>
        safely(() => {
            if (state === 'running' && !marks.has(stage)) {
                marks.set(stage, clock());
            }
        });

    return {
        start: () =>
            safely(() => {
                if (state !== 'idle') return;
                state = 'running';
                mark(FIRST_LOAD_STAGE.scriptsLoaded);
                safely(tab.start);
                watchdog = setTimeout(abandon, FIRST_LOAD_WATCHDOG_MS);
                globalThis.addEventListener?.('pagehide', abandon);
            }),
        setPage: next => {
            page = next;
        },
        mark,
        shown: details => {
            mark(FIRST_LOAD_STAGE.numbersShown);
            report(FIRST_LOAD_RESULT.shown, details);
        },
        failed: () => report(FIRST_LOAD_RESULT.error, nothing),
        cancel: () => safely(release),
    };
};
