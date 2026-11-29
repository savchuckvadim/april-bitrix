/**
 * Разговор из нескольких записей: связь прервалась, менеджер перезвонил.
 * Записи лежат на общей оси разговора подряд от 0 (пауза между звонками в ось
 * не входит). Здесь — перевод «общая секунда ↔ запись и секунда в ней», выбор
 * следующей записи со звуком и цель перемотки по реплике или подсветке.
 * Чистые функции; у обычного звонка поля `conversation` нет — ничего не
 * меняется.
 */
import type {
    CallPageCallDto,
    CallPageConversation,
    CallPageConversationRecord,
} from '../model/types';

/** Место на оси: запись и секунда от её начала. */
export interface CallPageAxisPlace {
    record: CallPageConversationRecord;
    sec: number;
}

/** Место реплики или подсветки: общая ось и (у разговора) запись с секундой. */
export interface CallPagePlace {
    startSec: number | null;
    record?: number;
    recordStartSec?: number;
}

/** Куда перемотать: секунда в записи; у разговора — ещё и номер записи. */
export interface CallPageSeekTarget {
    time: number;
    record?: number;
}

const isNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const isRecord = (value: unknown): value is CallPageConversationRecord =>
    typeof value === 'object' &&
    value !== null &&
    isNumber((value as CallPageConversationRecord).order) &&
    isNumber((value as CallPageConversationRecord).offsetSec) &&
    isNumber((value as CallPageConversationRecord).durationSec);

/**
 * Разговор страницы или null — обычный звонок. Разговор — это от двух записей
 * с понятными числами; записи — по порядку номеров. Кривой ответ считаем
 * обычным звонком: страница остаётся такой, как была.
 */
export function conversationOf(
    call: Pick<CallPageCallDto, 'conversation'>,
): CallPageConversation | null {
    const conversation = call.conversation;
    if (!conversation || !Array.isArray(conversation.records)) return null;
    const records = conversation.records;
    if (records.length < 2 || !records.every(isRecord)) return null;
    return {
        openedRecord: isNumber(conversation.openedRecord)
            ? conversation.openedRecord
            : null,
        records: [...records].sort((left, right) => left.order - right.order),
    };
}

/** Запись по порядковому номеру. */
export const recordByOrder = (
    records: readonly CallPageConversationRecord[],
    order: number,
): CallPageConversationRecord | null =>
    records.find(record => record.order === order) ?? null;

/** Длина всей оси разговора, секунд: конец последней записи. */
export const axisDurationSec = (
    records: readonly CallPageConversationRecord[],
): number =>
    records.reduce(
        (end, record) => Math.max(end, record.offsetSec + record.durationSec),
        0,
    );

/**
 * Общая секунда оси → запись и секунда в ней. Граница записей принадлежит
 * следующей записи; конец оси — концу последней. Секунда вне оси прижимается
 * к её краям. Записей нет — null.
 */
export function locateOnAxis(
    records: readonly CallPageConversationRecord[],
    axisSec: number,
): CallPageAxisPlace | null {
    const first = records[0];
    if (first === undefined) return null;
    const sec = Math.min(Math.max(axisSec, 0), axisDurationSec(records));
    let found = first;
    for (const record of records) {
        if (record.offsetSec <= sec) found = record;
    }
    return {
        record: found,
        sec: Math.min(Math.max(sec - found.offsetSec, 0), found.durationSec),
    };
}

/**
 * То же, но только в запись со звуком: секунда попала в запись без звука —
 * берём начало следующей записи со звуком, а если её нет — конец
 * предыдущей. Звука нет нигде — null.
 */
export function locatePlayable(
    records: readonly CallPageConversationRecord[],
    axisSec: number,
): CallPageAxisPlace | null {
    const place = locateOnAxis(records, axisSec);
    if (place === null || place.record.hasAudio) return place;
    const next = nextPlayableRecord(records, place.record.order);
    if (next !== null) return { record: next, sec: 0 };
    const previous = [...records]
        .reverse()
        .find(record => record.hasAudio && record.order < place.record.order);
    return previous ? { record: previous, sec: previous.durationSec } : null;
}

/**
 * Запись и секунда в ней → общая секунда оси. Секунда в записи не выходит за
 * её длину (звук чуть длиннее записанного не залезает в следующую запись).
 * Записи с таким номером нет — null.
 */
export function axisSecOf(
    records: readonly CallPageConversationRecord[],
    order: number,
    recordSec: number,
): number | null {
    const record = recordByOrder(records, order);
    if (record === null) return null;
    const inner = Math.max(recordSec, 0);
    return (
        record.offsetSec +
        (record.durationSec > 0 ? Math.min(inner, record.durationSec) : inner)
    );
}

/** Первая запись со звуком: с неё начинается плеер. */
export const firstPlayableRecord = (
    records: readonly CallPageConversationRecord[],
): CallPageConversationRecord | null =>
    records.find(record => record.hasAudio) ?? null;

/** Следующая после `order` запись со звуком; после последней — null. */
export const nextPlayableRecord = (
    records: readonly CallPageConversationRecord[],
    order: number,
): CallPageConversationRecord | null =>
    records.find(record => record.order > order && record.hasAudio) ?? null;

/**
 * Куда перемотать по реплике или подсветке. Обычный звонок — на её секунду
 * (нет времени — null). Разговор — в запись реплики на секунду внутри неё;
 * нет записи, секунды в ней или звука у записи — null (перемотки нет).
 */
export function seekTargetOf(
    place: CallPagePlace,
    conversation: CallPageConversation | null,
): CallPageSeekTarget | null {
    if (conversation === null) {
        return place.startSec === null ? null : { time: place.startSec };
    }
    const { record, recordStartSec } = place;
    if (!isNumber(record) || !isNumber(recordStartSec)) return null;
    const target = recordByOrder(conversation.records, record);
    return target !== null && target.hasAudio
        ? { time: Math.max(recordStartSec, 0), record }
        : null;
}
