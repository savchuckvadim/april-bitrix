import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CALLS_LIST_TEXT, type CallsListItem } from '@/modules/entities/calls-list';
import { CallsListHead } from '../components/CallsListHead';
import { CallsListRow } from '../components/CallsListRow';

const T = CALLS_LIST_TEXT;

const item = (patch: Partial<CallsListItem> = {}): CallsListItem => ({
    transcriptionId: 't-1',
    startedAt: '2026-11-18T12:00:00.000Z',
    managerId: '12',
    managerName: 'Иван Петров',
    durationSec: 412,
    callType: 'first',
    callTypeTitle: 'Первичный',
    aiScore: 7,
    client: 'ООО «Ромашка»',
    reviews: { count: 2, disagreeCount: 0, avgLeaderScore: null, mine: null, lastAt: null },
    badges: [{ id: 'b1', title: 'Не назвал цену', tone: 'bad' }],
    url: 'https://example.test/call/abc',
    ...patch,
});

const html = (row: CallsListItem): string =>
    renderToStaticMarkup(
        createElement(
            'table',
            null,
            createElement('tbody', null, createElement(CallsListRow, { item: row })),
        ),
    );

const cellsCount = (markup: string): number => (markup.match(/<td[\s>]/g) ?? []).length;

describe('CallsListRow — разговор из нескольких записей', () => {
    it('обычный звонок: восемь ячеек, оценка, бейджи, отзывы, «Открыть» — без пометок разговора', () => {
        const markup = html(item());
        expect(cellsCount(markup)).toBe(8);
        expect(markup).toContain(T.table.openLink);
        expect(markup).toContain('Не назвал цену');
        expect(markup).toContain('2 отзыва');
        expect(markup).not.toContain('разговор из');
        expect(markup).not.toContain(T.conversation.early);
        expect(markup).not.toContain(T.conversation.earlyLink);
        expect(markup).not.toContain('opacity-60');
    });

    it('главная запись: пометка «разговор из N записей» с подсказкой, всё остальное как у обычной', () => {
        const markup = html(item({ recordsCount: 3 }));
        expect(cellsCount(markup)).toBe(8);
        expect(markup).toContain('разговор из 3 записей');
        expect(markup).toContain(T.conversation.markHint);
        expect(markup).toContain(T.table.openLink);
        expect(markup).toContain('2 отзыва');
        expect(markup).not.toContain('opacity-60');
    });

    it('ранняя запись: приглушена, «Часть разговора» и «Разбор всего разговора» вместо оценки, бейджей и отзывов', () => {
        const markup = html(
            item({
                recordsCount: undefined,
                mainTranscriptionId: 't-9',
                recordOrder: 1,
                aiScore: null,
            }),
        );
        expect(cellsCount(markup)).toBe(7);
        expect(markup).toContain('opacity-60');
        expect(markup).toContain(T.conversation.early);
        expect(markup).toContain(T.conversation.earlyLink);
        expect(markup).toContain('colSpan="2"');
        expect(markup).not.toContain(T.table.openLink);
        expect(markup).not.toContain('Не назвал цену');
        expect(markup).not.toContain('отзыв');
        expect(markup).not.toContain('не оценён');
        expect(markup).not.toContain('разговор из');
    });

    it('ранняя запись: дата, менеджер, клиент, тип и своя длительность — как у обычной строки', () => {
        const markup = html(item({ mainTranscriptionId: 't-9', durationSec: 95 }));
        expect(markup).toContain('Иван Петров');
        expect(markup).toContain('ООО «Ромашка»');
        expect(markup).toContain('Первичный');
        expect(markup).toContain('1 мин 35 с');
        expect(markup).toContain('18.11.2026');
    });

    it('ранняя запись: ссылка ведёт по url строки с пометкой «из списка»', () => {
        const markup = html(item({ mainTranscriptionId: 't-9' }));
        expect(markup).toContain('href="https://example.test/call/abc?from=calls"');
    });

    it('ранняя запись без ссылки: «нет ссылки», как у обычной', () => {
        const markup = html(item({ mainTranscriptionId: 't-9', url: null }));
        expect(markup).toContain(T.table.noLink);
        expect(markup).not.toContain(T.conversation.earlyLink);
    });
});

describe('CallsListRow и CallsListHead — оценки скрыты видом разбора', () => {
    const hidden = (row: CallsListItem): string =>
        renderToStaticMarkup(
            createElement(
                'table',
                null,
                createElement(
                    'tbody',
                    null,
                    createElement(CallsListRow, { item: row, hideScores: true }),
                ),
            ),
        );
    const head = (hideScores: boolean): string =>
        renderToStaticMarkup(
            createElement('table', null, createElement(CallsListHead, { hideScores })),
        );

    it('шапка: без колонки «Оценка AI», остальные на месте', () => {
        expect(head(false)).toContain(T.table.aiScore);
        const markup = head(true);
        expect(markup).not.toContain(T.table.aiScore);
        expect(markup).toContain(T.table.reviews);
        expect((markup.match(/<th[\s>]/g) ?? []).length).toBe(7);
    });

    it('строка: семь ячеек, ни оценки, ни «—» вместо неё', () => {
        const markup = hidden(item({ aiScore: null }));
        expect(cellsCount(markup)).toBe(7);
        expect(markup).not.toContain('>—<');
        expect(markup).not.toContain('null');
        expect(markup).toContain('2 отзыва');
        expect(markup).toContain(T.table.openLink);
    });

    it('оценка пришла от сервера по ошибке — всё равно не показывается', () => {
        const markup = hidden(item({ aiScore: 7 }));
        expect(cellsCount(markup)).toBe(7);
        expect(markup).not.toContain('>7<');
    });

    it('мой отзыв без оценки — «мой: согласен», без пустого числа', () => {
        const markup = hidden(
            item({
                reviews: {
                    count: 1,
                    disagreeCount: 0,
                    avgLeaderScore: null,
                    mine: { leaderScore: null, agree: true },
                    lastAt: null,
                },
            }),
        );
        expect(markup).toContain('мой: согласен');
        expect(markup).not.toContain('null');
    });

    it('ранняя запись: «Часть разговора» на одну колонку — семь ячеек под семь колонок', () => {
        const markup = hidden(item({ mainTranscriptionId: 't-9', recordOrder: 1, aiScore: null }));
        expect(cellsCount(markup)).toBe(7);
        expect(markup).not.toContain('colSpan="2"');
        expect(markup).toContain(T.conversation.early);
    });

    it('пометка несогласия: подсказка о разборе AI вместо оценки', () => {
        const disagreed = item({
            reviews: { count: 2, disagreeCount: 1, avgLeaderScore: null, mine: null, lastAt: null },
        });
        const scoreless = hidden(disagreed);
        expect(scoreless).toContain('title="Руководители, не согласные с разбором AI"');
        expect(scoreless).not.toContain('с оценкой AI');
        expect(html(disagreed)).toContain('title="Руководители, не согласные с оценкой AI"');
    });
});
