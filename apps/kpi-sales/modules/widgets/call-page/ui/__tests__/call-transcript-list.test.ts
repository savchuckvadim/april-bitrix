import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
    CallPageConversation,
    CallPageConversationRecord,
    CallPageSegmentDto,
} from '@/modules/entities/call-page';
import type { CallPageSelectionState } from '../../model/use-call-page-selection';
import { CallConversationNote } from '../CallConversationNote';
import { CallTranscriptList } from '../CallTranscriptList';

const record = (
    patch: Partial<CallPageConversationRecord> &
        Pick<CallPageConversationRecord, 'order' | 'offsetSec' | 'durationSec'>,
): CallPageConversationRecord => ({
    startedAt: null,
    gapSec: null,
    hasAudio: true,
    ...patch,
});

const CONVERSATION: CallPageConversation = {
    openedRecord: null,
    records: [
        record({ order: 1, offsetSec: 0, durationSec: 100 }),
        record({ order: 2, offsetSec: 100, durationSec: 50, gapSec: 150 }),
        record({ order: 3, offsetSec: 150, durationSec: 30, gapSec: 20, hasAudio: false }),
    ],
};

const segment = (
    index: number,
    startSec: number,
    place: { record: number; recordStartSec: number } | null,
): CallPageSegmentDto => ({
    index,
    startSec,
    endSec: startSec + 4,
    speaker: null,
    text: `реплика номер ${index}`,
    ...(place ?? {}),
});

const noop = () => undefined;

const stateOf = (conversation: CallPageConversation | null): CallPageSelectionState => ({
    conversation,
    groups: [],
    selection: { kind: null, highlightId: null },
    tones: new Map(),
    labels: new Map(),
    seek: null,
    focusIndex: null,
    playingIndex: null,
    setCurrentSec: noop,
    toggleKind: noop,
    openHighlight: noop,
    openHighlightById: noop,
    openSegment: noop,
    clear: noop,
});

const list = (
    transcript: CallPageSegmentDto[],
    conversation: CallPageConversation | null,
    canPlay = true,
): string =>
    renderToStaticMarkup(
        createElement(CallTranscriptList, { transcript, state: stateOf(conversation), canPlay }),
    );

const PLAY_TITLE = 'Слушать с этого места';
const count = (markup: string, part: string): number => markup.split(part).length - 1;

describe('CallTranscriptList — расшифровка', () => {
    it('обычный звонок: только реплики, без разделителей', () => {
        const markup = list([segment(0, 3, null), segment(1, 9, null)], null);
        expect(markup).not.toContain('Запись');
        expect(count(markup, '<li')).toBe(2);
        expect(count(markup, PLAY_TITLE)).toBe(2);
    });

    it('обычный звонок без времени у реплик: перемотки нет, как раньше', () => {
        const timeless: CallPageSegmentDto = { ...segment(0, 0, null), startSec: null, endSec: null };
        const markup = list([timeless], null);
        expect(count(markup, PLAY_TITLE)).toBe(0);
        expect(count(markup, '<li')).toBe(1);
    });

    it('разговор: разделители перед первой репликой каждой записи', () => {
        const markup = list(
            [
                segment(0, 2, { record: 1, recordStartSec: 2 }),
                segment(1, 60, { record: 1, recordStartSec: 60 }),
                segment(2, 110, { record: 2, recordStartSec: 10 }),
            ],
            CONVERSATION,
        );
        expect(markup).toContain('Запись 1');
        expect(markup).toContain('Запись 2 · перезвон через 3 мин');
        expect(markup.indexOf('Запись 1')).toBeLessThan(markup.indexOf('реплика номер 0'));
        expect(markup.indexOf('реплика номер 1')).toBeLessThan(markup.indexOf('Запись 2'));
        expect(markup.indexOf('Запись 2')).toBeLessThan(markup.indexOf('реплика номер 2'));
    });

    it('разговор: у записи без звука — «записи нет», слушать с её реплик нельзя', () => {
        const markup = list(
            [
                segment(0, 2, { record: 1, recordStartSec: 2 }),
                segment(1, 155, { record: 3, recordStartSec: 5 }),
            ],
            CONVERSATION,
        );
        expect(markup).toContain('Запись 3 · перезвон меньше чем через минуту · записи нет');
        expect(count(markup, PLAY_TITLE)).toBe(1);
    });

    it('разговор: реплика без номера записи — перемотки нет', () => {
        const markup = list([segment(0, 2, null)], CONVERSATION);
        expect(count(markup, PLAY_TITLE)).toBe(0);
    });

    it('запись не играет — слушать нельзя ни у какой реплики', () => {
        const markup = list(
            [segment(0, 2, { record: 1, recordStartSec: 2 })],
            CONVERSATION,
            false,
        );
        expect(count(markup, PLAY_TITLE)).toBe(0);
    });
});

describe('CallConversationNote — пояснение в шапке', () => {
    const note = (openedRecord: number | null): string =>
        renderToStaticMarkup(
            createElement(CallConversationNote, {
                conversation: { ...CONVERSATION, openedRecord },
            }),
        );

    it('одна строка, если пришли не по ссылке на раннюю запись', () => {
        const markup = note(null);
        expect(markup).toContain('Разговор из 3 записей: связь прерывалась, менеджер перезванивал.');
        expect(markup).not.toContain('Вы открыли ссылку');
        expect(count(markup, '<p')).toBe(1);
    });

    it('вторая строка про открытую запись', () => {
        const markup = note(2);
        expect(markup).toContain('Вы открыли ссылку на запись 2. Показан разбор всего разговора.');
        expect(count(markup, '<p')).toBe(2);
    });
});
