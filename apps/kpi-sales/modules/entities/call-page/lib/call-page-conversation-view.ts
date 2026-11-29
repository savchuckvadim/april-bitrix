/**
 * Вид разговора из нескольких записей: пояснение в шапке, разделители между
 * записями в расшифровке и сама расшифровка с разделителями. Чистые функции.
 */
import type {
    CallPageConversation,
    CallPageConversationRecord,
    CallPageSegmentDto,
} from '../model/types';
import { CALL_CONVERSATION_TEXT } from './call-page-conversation.texts';

const T = CALL_CONVERSATION_TEXT;

/** Пояснение в шапке: сколько записей и, если пришли по ранней, какая открыта. */
export interface CallConversationNoteView {
    title: string;
    /** Вторая строка; пришли не по ссылке на раннюю запись — null. */
    opened: string | null;
}

export function conversationNote(
    conversation: CallPageConversation,
): CallConversationNoteView {
    return {
        title: T.note(conversation.records.length),
        opened:
            conversation.openedRecord === null
                ? null
                : T.opened(conversation.openedRecord),
    };
}

/**
 * Пауза до записи словами: минуты вверх («перезвон через 5 мин»), меньше
 * минуты — «перезвон меньше чем через минуту»; паузы нет (первая запись или
 * время неизвестно) — null.
 */
export function redialText(gapSec: number | null): string | null {
    if (gapSec === null || !Number.isFinite(gapSec)) return null;
    return gapSec < 60
        ? T.divider.redialSoon
        : T.divider.redial(Math.ceil(gapSec / 60));
}

/**
 * Подпись разделителя: «Запись 2 · перезвон через 5 мин»; у записи без звука
 * в конце — «записи нет».
 */
export function recordDividerLabel(record: CallPageConversationRecord): string {
    const parts = [T.divider.record(record.order), redialText(record.gapSec)];
    if (!record.hasAudio) parts.push(T.divider.noAudio);
    return parts
        .filter((part): part is string => part !== null)
        .join(T.divider.separator);
}

/** Строка расшифровки разговора: разделитель записи или реплика. */
export type CallTranscriptRow =
    | { kind: 'record'; record: CallPageConversationRecord }
    | { kind: 'segment'; segment: CallPageSegmentDto };

/**
 * Расшифровка разговора с разделителями: разделитель записи стоит перед её
 * первой репликой (и перед первой записью тоже). Записи без реплик не
 * теряются — их разделитель идёт перед репликой следующей записи или в конце.
 * Реплики без номера записи остаются на своих местах.
 */
export function transcriptRows(
    transcript: readonly CallPageSegmentDto[],
    records: readonly CallPageConversationRecord[],
): CallTranscriptRow[] {
    const rows: CallTranscriptRow[] = [];
    let next = 0;
    const openRecordsUpTo = (order: number) => {
        let record = records[next];
        while (record !== undefined && record.order <= order) {
            rows.push({ kind: 'record', record });
            next += 1;
            record = records[next];
        }
    };
    for (const segment of transcript) {
        if (typeof segment.record === 'number') openRecordsUpTo(segment.record);
        rows.push({ kind: 'segment', segment });
    }
    openRecordsUpTo(Number.POSITIVE_INFINITY);
    return rows;
}
