/**
 * Шапка страницы звонка: заголовок, по которому звонок можно найти, —
 * менеджер, номер разбора, клиент, дата и длительность. Чего нет в ответе,
 * того нет и в шапке (без «null» и пустых разделителей). Чистые функции.
 */
import {
    formatCallDate,
    formatDuration,
    type CallPageCallDto,
} from '@/modules/entities/call-page';
import { CALL_PAGE_HEADER_TEXT as T } from './call-page-header.texts';
import { textOrNull } from './call-page-values';

export interface CallPageHeaderView {
    title: string;
    /** «Разбор № 4806»; номера в ответе нет — null. */
    number: string | null;
    client: string | null;
    /** Дата и длительность — то, что есть. */
    details: string[];
}

/** Номер разбора словами; пустой или битый — null. */
const numberOf = (id: CallPageCallDto['transcriptionId']): string | null => {
    if (typeof id === 'number') return Number.isFinite(id) ? T.number(String(id)) : null;
    const text = textOrNull(id);
    return text === null ? null : T.number(text);
};

export function callPageHeaderView(
    call: Pick<
        CallPageCallDto,
        'managerName' | 'startedAt' | 'durationSec' | 'transcriptionId' | 'client'
    >,
): CallPageHeaderView {
    return {
        title: textOrNull(call.managerName) ?? T.noManager,
        number: numberOf(call.transcriptionId),
        client: textOrNull(call.client),
        details: [formatCallDate(call.startedAt), formatDuration(call.durationSec)].filter(
            (item): item is string => item !== null,
        ),
    };
}
