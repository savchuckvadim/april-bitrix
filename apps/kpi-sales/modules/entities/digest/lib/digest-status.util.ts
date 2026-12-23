import type { DigestStatus } from '../model/digest-slice';

/**
 * Запрос ждёт итог — опрос очереди продолжается: queued (данных нет или на
 * экране прежние) и partial (часть разделов показана, остальное считается).
 */
export const isDigestAwaiting = (status: DigestStatus): boolean =>
    status === 'queued' || status === 'partial';

/** Запрос в работе: загрузка, расчёт в очереди или догрузка частей. */
export const isDigestBusy = (status: DigestStatus): boolean =>
    status === 'loading' || isDigestAwaiting(status);
