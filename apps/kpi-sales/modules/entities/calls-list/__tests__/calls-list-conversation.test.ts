import { describe, expect, it } from 'vitest';
import {
    CALLS_LIST_TEXT,
    callsListCallsCount,
    callsListOverflowPage,
    callsListRowKind,
    conversationRecordsCount,
    isEarlyRecordRow,
    type CallsListItem,
} from '..';

const item = (patch: Partial<CallsListItem> = {}): CallsListItem => ({
    transcriptionId: 't-1',
    startedAt: '2026-11-18T07:42:00.000Z',
    managerId: '12',
    managerName: 'Иван Петров',
    durationSec: 412,
    callType: 'first',
    callTypeTitle: 'Первичный',
    aiScore: 7,
    client: 'ООО «Ромашка»',
    reviews: { count: 0, disagreeCount: 0, avgLeaderScore: null, mine: null, lastAt: null },
    url: 'https://example.test/call/abc',
    ...patch,
});

/* Правило владельца: тексты для людей — по-русски, без кодов. */
const FORBIDDEN = /[a-z]{3,}|_|админк|part/i;

describe('calls-list-conversation — строки разговора из нескольких записей', () => {
    it('обычный звонок: полей разговора нет — строка как раньше', () => {
        const plain = item();
        expect(callsListRowKind(plain)).toBe('plain');
        expect(isEarlyRecordRow(plain)).toBe(false);
        expect(conversationRecordsCount(plain)).toBeNull();
    });

    it.each([2, 3, 5])('главная запись: в разговоре %i записей', count => {
        const main = item({ recordsCount: count });
        expect(callsListRowKind(main)).toBe('main');
        expect(isEarlyRecordRow(main)).toBe(false);
        expect(conversationRecordsCount(main)).toBe(count);
    });

    it('кривое число записей — обычная строка, а не разговор', () => {
        for (const recordsCount of [0, 1, -3, 2.5, Number.NaN]) {
            expect(callsListRowKind(item({ recordsCount }))).toBe('plain');
        }
    });

    it('ранняя запись: есть номер расшифровки главной; число записей игнорируется', () => {
        const early = item({ mainTranscriptionId: 't-9', recordOrder: 1, recordsCount: 3 });
        expect(callsListRowKind(early)).toBe('early');
        expect(isEarlyRecordRow(early)).toBe(true);
        expect(conversationRecordsCount(early)).toBeNull();
    });

    it('пустой номер главной расшифровки — не ранняя запись', () => {
        expect(callsListRowKind(item({ mainTranscriptionId: '' }))).toBe('plain');
    });
});

describe('calls-list-conversation — подписи', () => {
    const mark = CALLS_LIST_TEXT.conversation.mark;

    it('«разговор из N записей» для 2, 3 и 5', () => {
        expect(mark(2)).toBe('разговор из 2 записей');
        expect(mark(3)).toBe('разговор из 3 записей');
        expect(mark(5)).toBe('разговор из 5 записей');
    });

    it('форма слова по числу: 11, 21, 22', () => {
        expect(mark(11)).toBe('разговор из 11 записей');
        expect(mark(21)).toBe('разговор из 21 записи');
        expect(mark(22)).toBe('разговор из 22 записей');
    });

    it('подсказка и тексты ранней строки — как согласовано', () => {
        const T = CALLS_LIST_TEXT.conversation;
        expect(T.markHint).toBe(
            'Связь прерывалась, разговор продолжился следующим звонком. Длительность — всего разговора.',
        );
        expect(T.early).toBe('Часть разговора');
        expect(T.earlyLink).toBe('Разбор всего разговора');
    });

    it('тексты по-русски, без кодов', () => {
        const T = CALLS_LIST_TEXT.conversation;
        for (const text of [mark(2), mark(5), T.markHint, T.early, T.earlyLink]) {
            expect(text).not.toMatch(FORBIDDEN);
        }
    });
});

describe('calls-list-conversation — счётчик найденных звонков', () => {
    it('ранние записи в счётчик не входят', () => {
        expect(callsListCallsCount({ total: 30, earlyRecordsTotal: 4 })).toBe(26);
        expect(callsListCallsCount({ total: 5, earlyRecordsTotal: 5 })).toBe(0);
    });

    it('ранних нет или поле не пришло — число как раньше', () => {
        expect(callsListCallsCount({ total: 30 })).toBe(30);
        expect(callsListCallsCount({ total: 30, earlyRecordsTotal: 0 })).toBe(30);
        expect(callsListCallsCount({ total: 0 })).toBe(0);
    });

    it('кривое число ранних не ломает счётчик', () => {
        expect(callsListCallsCount({ total: 10, earlyRecordsTotal: -2 })).toBe(10);
        expect(callsListCallsCount({ total: 10, earlyRecordsTotal: Number.NaN })).toBe(10);
        expect(callsListCallsCount({ total: 3, earlyRecordsTotal: 8 })).toBe(0);
    });

    it('страницы считаются по total вместе с ранними строками', () => {
        // total = 60 (с ранними), страница 4 по 25 — за последней (3-й): назад на 3-ю.
        expect(callsListOverflowPage({ page: 4, pageSize: 25 }, { total: 60, itemsCount: 0 })).toBe(3);
        expect(callsListOverflowPage({ page: 3, pageSize: 25 }, { total: 60, itemsCount: 10 })).toBeNull();
    });
});
