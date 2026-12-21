/**
 * «ResizeObserver loop completed with undelivered notifications» и
 * «ResizeObserver loop limit exceeded» — предупреждения спецификации: браузер
 * сообщает, что наблюдатель размеров не успел за один кадр. Это не поломка,
 * но window получает их как событие error, причём без объекта error.
 * Выпадающие списки (Radix Popover + cmdk) меряют себя на открытии и
 * закрытии и вызывают его при выборе значения.
 */
const RESIZE_OBSERVER_NOISE = /^ResizeObserver loop (completed with undelivered notifications|limit exceeded)/i;

export const isResizeObserverNoise = (
    event: Pick<ErrorEvent, 'error' | 'message'>,
): boolean =>
    !event.error && RESIZE_OBSERVER_NOISE.test(event.message ?? '');
