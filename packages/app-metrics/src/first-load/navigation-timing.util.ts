/** Миллисекунды от открытия страницы. */
export type FirstLoadClock = () => number;

/**
 * Часы замера: `performance.now` (отсчёт от навигации), в старых браузерах —
 * `Date.now` от начала навигации, а без него — от создания часов.
 */
export const createClock = (): FirstLoadClock => {
    const perf = globalThis.performance;
    if (perf && typeof perf.now === 'function') return () => perf.now();
    const origin = perf?.timing?.navigationStart || Date.now();
    return () => Date.now() - origin;
};

/**
 * Когда разобран документ, мс от навигации; null — браузер не говорит.
 * Новый интерфейс таймингов, в старых браузерах — `performance.timing`.
 */
export const readDocumentMs = (): number | null => {
    try {
        const perf = globalThis.performance;
        if (!perf) return null;
        const entry = perf.getEntriesByType?.('navigation')[0] as
            | PerformanceNavigationTiming
            | undefined;
        if (entry) {
            return entry.domContentLoadedEventEnd || entry.responseStart || null;
        }
        const timing = perf.timing;
        if (!timing?.navigationStart) return null;
        const end = timing.domContentLoadedEventEnd || timing.responseStart;
        return end ? end - timing.navigationStart : null;
    } catch {
        return null;
    }
};
