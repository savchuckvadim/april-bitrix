import { describe, expect, it } from 'vitest';
import {
    CALL_CONVERSATION_TEXT,
    axisDurationSec,
    axisSecOf,
    conversationNote,
    conversationOf,
    firstPlayableRecord,
    locateOnAxis,
    locatePlayable,
    nextPlayableRecord,
    playingSegmentIndex,
    recordByOrder,
    recordDividerLabel,
    redialText,
    seekTargetOf,
    transcriptRows,
    type CallPageCallDto,
    type CallPageConversation,
    type CallPageConversationRecord,
    type CallPageSegmentDto,
} from '..';

const record = (
    patch: Partial<CallPageConversationRecord> &
        Pick<CallPageConversationRecord, 'order' | 'offsetSec' | 'durationSec'>,
): CallPageConversationRecord => ({
    startedAt: null,
    gapSec: null,
    hasAudio: true,
    ...patch,
});

/** Четыре записи: ось 0–200 с; у третьей нет звука. */
const RECORDS: CallPageConversationRecord[] = [
    record({ order: 1, offsetSec: 0, durationSec: 100 }),
    record({ order: 2, offsetSec: 100, durationSec: 50, gapSec: 150 }),
    record({ order: 3, offsetSec: 150, durationSec: 30, gapSec: 30, hasAudio: false }),
    record({ order: 4, offsetSec: 180, durationSec: 20, gapSec: 61 }),
];

const conversation = (
    records: CallPageConversationRecord[] = RECORDS,
    openedRecord: number | null = null,
): CallPageConversation => ({ openedRecord, records });

const withoutAudio = (...orders: number[]): CallPageConversationRecord[] =>
    RECORDS.map(item => (orders.includes(item.order) ? { ...item, hasAudio: false } : item));

/* Правило владельца: тексты для людей — по-русски, без кодов. */
const FORBIDDEN = /[a-z]{3,}|_|админк|part/i;

describe('call-page-conversation — разговор страницы', () => {
    const call = (conv?: unknown): Pick<CallPageCallDto, 'conversation'> => ({
        conversation: conv as CallPageCallDto['conversation'],
    });

    it('ответ без conversation — обычный звонок', () => {
        expect(conversationOf(call())).toBeNull();
        expect(conversationOf(call(null))).toBeNull();
    });

    it('одна запись или пустой список — не разговор', () => {
        expect(conversationOf(call(conversation([RECORDS[0]!])))).toBeNull();
        expect(conversationOf(call(conversation([])))).toBeNull();
    });

    it('кривые записи — обычный звонок, а не падение страницы', () => {
        expect(conversationOf(call({ openedRecord: null, records: 'x' }))).toBeNull();
        expect(
            conversationOf(call({ openedRecord: null, records: [{ order: 1 }, { order: 2 }] })),
        ).toBeNull();
    });

    it('разговор: записи по порядку номеров, openedRecord сохраняется', () => {
        const reversed = [...RECORDS].reverse();
        const result = conversationOf(call(conversation(reversed, 2)));
        expect(result?.records.map(item => item.order)).toEqual([1, 2, 3, 4]);
        expect(result?.openedRecord).toBe(2);
        expect(conversationOf(call(conversation(RECORDS, null)))?.openedRecord).toBeNull();
    });

    it('длина оси — конец последней записи; запись по номеру', () => {
        expect(axisDurationSec(RECORDS)).toBe(200);
        expect(axisDurationSec([])).toBe(0);
        expect(recordByOrder(RECORDS, 3)?.hasAudio).toBe(false);
        expect(recordByOrder(RECORDS, 9)).toBeNull();
    });
});

describe('call-page-conversation — общая секунда → запись и секунда в ней', () => {
    const at = (sec: number) => {
        const place = locateOnAxis(RECORDS, sec);
        return place && { order: place.record.order, sec: place.sec };
    };

    it('внутри записей', () => {
        expect(at(0)).toEqual({ order: 1, sec: 0 });
        expect(at(37)).toEqual({ order: 1, sec: 37 });
        expect(at(149.5)).toEqual({ order: 2, sec: 49.5 });
    });

    it('граница записей принадлежит следующей записи', () => {
        expect(at(99)).toEqual({ order: 1, sec: 99 });
        expect(at(100)).toEqual({ order: 2, sec: 0 });
        expect(at(150)).toEqual({ order: 3, sec: 0 });
        expect(at(180)).toEqual({ order: 4, sec: 0 });
    });

    it('последняя секунда оси — конец последней записи', () => {
        expect(at(200)).toEqual({ order: 4, sec: 20 });
        expect(at(199)).toEqual({ order: 4, sec: 19 });
    });

    it('секунда вне оси прижимается к краям; записей нет — null', () => {
        expect(at(-5)).toEqual({ order: 1, sec: 0 });
        expect(at(999)).toEqual({ order: 4, sec: 20 });
        expect(locateOnAxis([], 10)).toBeNull();
    });

    it('запись без звука: берём следующую запись со звуком с начала', () => {
        const place = locatePlayable(RECORDS, 160);
        expect(place && { order: place.record.order, sec: place.sec }).toEqual({
            order: 4,
            sec: 0,
        });
    });

    it('после записи без звука других нет — конец предыдущей записи со звуком', () => {
        const place = locatePlayable(withoutAudio(3, 4), 190);
        expect(place && { order: place.record.order, sec: place.sec }).toEqual({
            order: 2,
            sec: 50,
        });
    });

    it('запись со звуком остаётся как есть; звука нигде нет — null', () => {
        const place = locatePlayable(RECORDS, 120);
        expect(place && { order: place.record.order, sec: place.sec }).toEqual({
            order: 2,
            sec: 20,
        });
        expect(locatePlayable(withoutAudio(1, 2, 3, 4), 50)).toBeNull();
    });
});

describe('call-page-conversation — запись и секунда в ней → общая секунда', () => {
    it('смещение записи плюс секунда в ней', () => {
        expect(axisSecOf(RECORDS, 1, 0)).toBe(0);
        expect(axisSecOf(RECORDS, 2, 10)).toBe(110);
        expect(axisSecOf(RECORDS, 4, 20)).toBe(200);
    });

    it('секунда за длиной записи не залезает в следующую; минус — в начало', () => {
        expect(axisSecOf(RECORDS, 1, 130)).toBe(100);
        expect(axisSecOf(RECORDS, 2, -4)).toBe(100);
    });

    it('такой записи нет — null', () => {
        expect(axisSecOf(RECORDS, 9, 5)).toBeNull();
    });

    it('туда и обратно: каждая целая секунда оси возвращается той же', () => {
        for (const sec of [0, 37, 99, 100, 149, 150, 179, 180, 199]) {
            const place = locateOnAxis(RECORDS, sec);
            expect(place).not.toBeNull();
            expect(axisSecOf(RECORDS, place!.record.order, place!.sec)).toBe(sec);
        }
    });
});

describe('call-page-conversation — какая запись играет дальше', () => {
    it('следующая запись со звуком: запись без звука пропускается', () => {
        expect(nextPlayableRecord(RECORDS, 1)?.order).toBe(2);
        expect(nextPlayableRecord(RECORDS, 2)?.order).toBe(4);
    });

    it('после последней — null (стоп)', () => {
        expect(nextPlayableRecord(RECORDS, 4)).toBeNull();
        expect(nextPlayableRecord(withoutAudio(4), 2)).toBeNull();
    });

    it('плеер начинается с первой записи со звуком', () => {
        expect(firstPlayableRecord(RECORDS)?.order).toBe(1);
        expect(firstPlayableRecord(withoutAudio(1))?.order).toBe(2);
        expect(firstPlayableRecord(withoutAudio(1, 2, 3, 4))).toBeNull();
    });
});

describe('call-page-conversation — куда перемотать по реплике или подсветке', () => {
    it('обычный звонок: на секунду реплики; без времени — перемотки нет', () => {
        expect(seekTargetOf({ startSec: 12 }, null)).toEqual({ time: 12 });
        expect(seekTargetOf({ startSec: 0 }, null)).toEqual({ time: 0 });
        expect(seekTargetOf({ startSec: null }, null)).toBeNull();
    });

    it('обычный звонок: поля записи игнорируются', () => {
        expect(seekTargetOf({ startSec: 12, record: 2, recordStartSec: 5 }, null)).toEqual({
            time: 12,
        });
    });

    it('разговор: запись и секунда внутри неё', () => {
        expect(
            seekTargetOf({ startSec: 130, record: 2, recordStartSec: 30 }, conversation()),
        ).toEqual({ time: 30, record: 2 });
    });

    it('разговор: реплика без записи или без секунды в записи — перемотки нет', () => {
        expect(seekTargetOf({ startSec: 130 }, conversation())).toBeNull();
        expect(seekTargetOf({ startSec: 130, record: 2 }, conversation())).toBeNull();
        expect(seekTargetOf({ startSec: null, recordStartSec: 3 }, conversation())).toBeNull();
    });

    it('разговор: записи нет в списке или у неё нет звука — перемотки нет', () => {
        expect(
            seekTargetOf({ startSec: 160, record: 3, recordStartSec: 10 }, conversation()),
        ).toBeNull();
        expect(
            seekTargetOf({ startSec: 160, record: 9, recordStartSec: 10 }, conversation()),
        ).toBeNull();
    });
});

describe('call-page-conversation — пояснение в шапке', () => {
    it('без openedRecord — одна строка', () => {
        const note = conversationNote(conversation(RECORDS, null));
        expect(note.title).toBe(
            'Разговор из 4 записей: связь прерывалась, менеджер перезванивал.',
        );
        expect(note.opened).toBeNull();
    });

    it('с openedRecord — вторая строка про открытую запись', () => {
        const note = conversationNote(conversation(RECORDS, 2));
        expect(note.opened).toBe(
            'Вы открыли ссылку на запись 2. Показан разбор всего разговора.',
        );
    });

    it('форма слова по числу записей', () => {
        expect(CALL_CONVERSATION_TEXT.note(2)).toContain('из 2 записей');
        expect(CALL_CONVERSATION_TEXT.note(3)).toContain('из 3 записей');
        expect(CALL_CONVERSATION_TEXT.note(21)).toContain('из 21 записи');
    });
});

describe('call-page-conversation — разделители записей', () => {
    it('первая запись: просто «Запись 1»', () => {
        expect(recordDividerLabel(RECORDS[0]!)).toBe('Запись 1');
    });

    it('перезвон через минуты — округление вверх', () => {
        expect(recordDividerLabel(RECORDS[1]!)).toBe('Запись 2 · перезвон через 3 мин');
        expect(recordDividerLabel(RECORDS[3]!)).toBe('Запись 4 · перезвон через 2 мин');
        expect(redialText(60)).toBe('перезвон через 1 мин');
        expect(redialText(120)).toBe('перезвон через 2 мин');
        expect(redialText(3600)).toBe('перезвон через 60 мин');
    });

    it('меньше минуты — «меньше чем через минуту»', () => {
        expect(redialText(59)).toBe('перезвон меньше чем через минуту');
        expect(redialText(0)).toBe('перезвон меньше чем через минуту');
    });

    it('паузу не знаем — просто «Запись K»', () => {
        expect(redialText(null)).toBeNull();
        expect(redialText(Number.NaN)).toBeNull();
        expect(
            recordDividerLabel(record({ order: 2, offsetSec: 100, durationSec: 50 })),
        ).toBe('Запись 2');
    });

    it('запись без звука — подпись «записи нет»', () => {
        expect(recordDividerLabel(RECORDS[2]!)).toBe(
            'Запись 3 · перезвон меньше чем через минуту · записи нет',
        );
        expect(
            recordDividerLabel(
                record({ order: 1, offsetSec: 0, durationSec: 10, hasAudio: false }),
            ),
        ).toBe('Запись 1 · записи нет');
    });

    it('тексты по-русски, без кодов', () => {
        const T = CALL_CONVERSATION_TEXT;
        const texts = [
            T.note(3),
            T.opened(2),
            T.player(2, 4),
            T.divider.record(2),
            T.divider.redial(5),
            T.divider.redialSoon,
            T.divider.noAudio,
        ];
        for (const text of texts) expect(text).not.toMatch(FORBIDDEN);
    });
});

describe('call-page-conversation — расшифровка с разделителями', () => {
    const segment = (
        index: number,
        startSec: number,
        recordOrder?: number,
    ): CallPageSegmentDto => ({
        index,
        startSec,
        endSec: startSec + 4,
        speaker: null,
        text: `реплика ${index}`,
        ...(recordOrder === undefined
            ? {}
            : {
                  record: recordOrder,
                  recordStartSec: startSec - (recordByOrder(RECORDS, recordOrder)?.offsetSec ?? 0),
              }),
    });

    const label = (row: ReturnType<typeof transcriptRows>[number]): string =>
        row.kind === 'record' ? `запись ${row.record.order}` : `реплика ${row.segment.index}`;

    it('разделитель перед первой репликой каждой записи, и перед первой тоже', () => {
        const transcript = [
            segment(0, 1, 1),
            segment(1, 50, 1),
            segment(2, 110, 2),
            segment(3, 185, 4),
        ];
        expect(transcriptRows(transcript, RECORDS).map(label)).toEqual([
            'запись 1',
            'реплика 0',
            'реплика 1',
            'запись 2',
            'реплика 2',
            'запись 3', // у третьей записи реплик нет — разделитель не теряется
            'запись 4',
            'реплика 3',
        ]);
    });

    it('записи без реплик в конце — разделители идут после последней реплики', () => {
        const rows = transcriptRows([segment(0, 1, 1)], RECORDS);
        expect(rows.map(label)).toEqual([
            'запись 1',
            'реплика 0',
            'запись 2',
            'запись 3',
            'запись 4',
        ]);
    });

    it('реплика без номера записи остаётся на месте, разделителей не добавляет', () => {
        const rows = transcriptRows([segment(0, 1), segment(1, 120, 2)], RECORDS);
        expect(rows.map(label)).toEqual([
            'реплика 0',
            'запись 1',
            'запись 2',
            'реплика 1',
            'запись 3',
            'запись 4',
        ]);
    });

    it('обычный звонок: записей нет — только реплики, как раньше', () => {
        const transcript = [segment(0, 1), segment(1, 8)];
        const rows = transcriptRows(transcript, []);
        expect(rows.every(row => row.kind === 'segment')).toBe(true);
        expect(rows.map(label)).toEqual(['реплика 0', 'реплика 1']);
    });

    it('подсветка звучащей реплики идёт по общей оси', () => {
        const transcript = [segment(0, 1, 1), segment(1, 110, 2), segment(2, 185, 4)];
        const axisSec = axisSecOf(RECORDS, 2, 12) ?? 0; // запись 2, секунда 12 → ось 112
        expect(playingSegmentIndex(transcript, axisSec)).toBe(1);
        expect(playingSegmentIndex(transcript, axisSecOf(RECORDS, 4, 7))).toBe(2);
        expect(playingSegmentIndex(transcript, axisSecOf(RECORDS, 1, 5))).toBe(0);
    });
});
