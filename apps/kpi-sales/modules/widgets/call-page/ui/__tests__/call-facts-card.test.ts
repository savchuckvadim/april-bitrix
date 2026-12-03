import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CallPageFactDto } from '@/modules/entities/call-page';
import { CallFactsCard } from '../CallFactsCard';

/*
 * «Итоги разговора»: у чек-листов «Хвост» и «5К» каждая строка со своим цветом,
 * у остальных строк, у старого сервера и при пустых `lines` — значение целиком
 * одним цветом строки, разметка как раньше.
 */

const noop = () => undefined;
const render = (facts: CallPageFactDto[], onOpenHighlight = noop): string =>
    renderToStaticMarkup(createElement(CallFactsCard, { facts, onOpenHighlight }));
const count = (markup: string, part: string): number => markup.split(part).length - 1;

const TAIL_VALUE = 'не выполнен\nКП предложено\nДата решения не названа\nИТОГ: 1 из 2';
const TAIL_LINES: NonNullable<CallPageFactDto['lines']> = [
    { text: 'не выполнен', tone: 'bad' },
    { text: 'КП предложено', tone: 'good' },
    { text: 'Дата решения не названа', tone: 'warn' },
    { text: 'ИТОГ: 1 из 2', tone: 'neutral' },
];

const tail = (patch: Partial<CallPageFactDto> = {}): CallPageFactDto => ({
    label: 'Чек-лист ХВОСТ',
    value: TAIL_VALUE,
    tone: 'bad',
    ...patch,
});

const line = (tone: string, text: string): string =>
    `<div class="whitespace-pre-line text-${tone}">${text}</div>`;

describe('CallFactsCard — строка итогов со `lines`', () => {
    const markup = render([tail({ lines: TAIL_LINES })]);

    it('каждая строка — отдельный блок со своим классом цвета', () => {
        expect(markup).toContain(line('destructive', 'не выполнен'));
        expect(markup).toContain(line('success', 'КП предложено'));
        expect(markup).toContain(line('warning', 'Дата решения не названа'));
        expect(markup).toContain(line('foreground', 'ИТОГ: 1 из 2'));
    });

    it('выполненный пункт не красится в красный из-за цвета самой строки', () => {
        expect(markup).not.toContain('text-destructive">КП предложено');
        expect(markup).not.toContain('text-destructive">Дата решения не названа');
    });

    it('строки идут в том порядке, в каком пришли', () => {
        const positions = TAIL_LINES.map(item => markup.indexOf(item.text));
        expect(positions.every(position => position >= 0)).toBe(true);
        expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    });

    it('значение целиком одним куском не рисуется', () => {
        expect(markup).not.toContain('<span class="whitespace-pre-line');
        expect(markup).not.toContain('не выполнен\nКП предложено');
        expect(count(markup, '<div class="whitespace-pre-line')).toBe(TAIL_LINES.length);
    });

    it('разметка списка и отступы карточки прежние', () => {
        expect(markup).toContain('Итоги разговора');
        expect(markup).toContain('<dt class="text-muted-foreground">Чек-лист ХВОСТ</dt>');
        expect(markup).toContain('<dd class="space-x-2"><div>');
    });

    it('перенос внутри текста пункта остаётся в одном блоке с pre-line', () => {
        const text = '2. ЧТО ПРЕДЛОЖИЛИ — ✓ озвучен.\nпродолжение пункта';
        const multiline = render([tail({ lines: [{ text, tone: 'good' }] })]);
        expect(multiline).toContain(line('success', text));
        expect(count(multiline, '<div class="whitespace-pre-line')).toBe(1);
    });

    it('текст пункта выводится как текст, а не как разметка', () => {
        const unsafe = render([tail({ lines: [{ text: '<b>КП</b>', tone: 'good' }] })]);
        expect(unsafe).toContain('&lt;b&gt;КП&lt;/b&gt;');
        expect(unsafe).not.toContain('<b>');
    });

    it('кнопка «Показать в разговоре» одна на строку, а не на каждый пункт', () => {
        const withButton = render([tail({ lines: TAIL_LINES, highlightId: 'tail-1' })]);
        expect(count(withButton, 'Показать в разговоре')).toBe(1);
        expect(count(markup, 'Показать в разговоре')).toBe(0);
    });
});

describe('CallFactsCard — строка итогов без `lines`', () => {
    const OLD = `<dd class="space-x-2"><span class="whitespace-pre-line text-destructive">${TAIL_VALUE}</span></dd>`;

    it('нет поля (старый сервер) — значение целиком одним цветом строки', () => {
        const markup = render([tail()]);
        expect(markup).toContain(OLD);
        expect(markup).not.toContain('<div class="whitespace-pre-line');
    });

    it('пустой список и null — ровно как без поля', () => {
        const plain = render([tail()]);
        expect(render([tail({ lines: [] })])).toBe(plain);
        expect(render([tail({ lines: null })])).toBe(plain);
    });

    it('обычная строка итогов рисуется по-старому рядом с чек-листом', () => {
        const markup = render([
            { label: 'Следующий шаг', value: 'Встреча в пятницу', tone: 'good' },
            tail({ lines: TAIL_LINES }),
        ]);
        expect(markup).toContain(
            '<dd class="space-x-2"><span class="whitespace-pre-line text-success">Встреча в пятницу</span></dd>',
        );
        expect(markup).toContain(line('destructive', 'не выполнен'));
    });

    it('кнопка «Показать в разговоре» у обычной строки остаётся', () => {
        const markup = render([
            { label: 'Цена', value: 'Назвал', tone: 'good', highlightId: 'price-1' },
        ]);
        expect(count(markup, 'Показать в разговоре')).toBe(1);
    });

    it('итогов нет — карточки нет', () => {
        expect(render([])).toBe('');
    });
});
