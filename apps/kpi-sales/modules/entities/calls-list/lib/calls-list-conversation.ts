/**
 * Разговор из нескольких записей в списке разборов: какая строка главная,
 * какая ранняя, подпись «разговор из N записей», сколько звонков нашлось.
 * Все новые поля ответа необязательные: их нет у обычного звонка и у старого
 * бэка — тогда строка и счётчик такие же, как раньше. Чистые функции.
 */
import type { CallsListItem, CallsListResponse } from '../model/types';

/** Вид строки списка: обычный звонок, главная запись разговора или ранняя. */
export type CallsListRowKind = 'plain' | 'main' | 'early';

type EarlyFields = Pick<CallsListItem, 'mainTranscriptionId'>;
type MainFields = Pick<CallsListItem, 'recordsCount'>;

/** Ранняя запись разговора: у неё есть номер расшифровки главной записи. */
export const isEarlyRecordRow = (item: EarlyFields): boolean =>
    typeof item.mainTranscriptionId === 'string' && item.mainTranscriptionId !== '';

/**
 * Сколько записей в разговоре — у главной записи (от 2); у ранней записи,
 * обычного звонка и при кривом числе — null.
 */
export function conversationRecordsCount(
    item: EarlyFields & MainFields,
): number | null {
    if (isEarlyRecordRow(item)) return null;
    const count = item.recordsCount;
    return typeof count === 'number' && Number.isInteger(count) && count >= 2
        ? count
        : null;
}

export function callsListRowKind(item: EarlyFields & MainFields): CallsListRowKind {
    if (isEarlyRecordRow(item)) return 'early';
    return conversationRecordsCount(item) === null ? 'plain' : 'main';
}

/**
 * Сколько звонков нашлось под фильтры: все строки без ранних записей
 * разговоров. Страницы считаются по `total` (ранние строки в нём есть), а
 * счётчик над списком — по этому числу.
 */
export function callsListCallsCount(
    response: Pick<CallsListResponse, 'total' | 'earlyRecordsTotal'>,
): number {
    const early = response.earlyRecordsTotal;
    const earlyCount =
        typeof early === 'number' && Number.isFinite(early) && early > 0 ? early : 0;
    return Math.max(0, response.total - earlyCount);
}
