import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ResultChip, type ResultChipProps } from '../components/ResultChip';

const render = (props: Partial<ResultChipProps> = {}): string =>
    renderToStaticMarkup(
        createElement(ResultChip, {
            name: 'Обучение',
            tone: 'event-warm',
            isDone: false,
            isLocked: false,
            onToggle: () => undefined,
            ...props,
        }),
    );

/** Классы, от которых зависит размер чипа. */
const getSizeClasses = (html: string): string[] =>
    (html.match(/class="([^"]*)"/)?.[1] ?? '')
        .split(' ')
        .filter(name =>
            /^(h|px|py|text-xs|font|border)(-?\d.*|-medium)?$/.test(name),
        );

describe('чип результата', () => {
    it('невыбранный — кнопка, состояние слышит чтец', () => {
        const html = render();
        expect(html).toMatch(/^<button[^>]*aria-pressed="false"/);
        expect(html).not.toContain('+1');
        expect(html).not.toContain('bg-event-warm');
    });

    it('выбранный залит цветом типа и помечен «+1»', () => {
        const html = render({ isDone: true });
        expect(html).toMatch(/^<button[^>]*aria-pressed="true"/);
        expect(html).toContain('+1');
        expect(html).toContain('bg-event-warm');
    });

    it('размер от выбора не меняется', () => {
        const sizes = getSizeClasses(render());
        expect(sizes).toEqual([
            'h-7',
            'border',
            'px-2.5',
            'text-xs',
            'font-medium',
        ]);
        expect(getSizeClasses(render({ isDone: true }))).toEqual(sizes);
        expect(
            getSizeClasses(render({ isDone: true, isLocked: true })),
        ).toEqual(sizes);
    });

    it('тип самой задачи выглядит выбранным, но не кнопка', () => {
        const html = render({ isDone: true, isLocked: true });
        expect(html).not.toContain('<button');
        expect(html).toContain('bg-event-warm');
        expect(html).toContain('+1');
        expect(html).toContain('уже отмечено');
    });

    it('событие не состоялось — отметки нет, поставить её нельзя', () => {
        const html = render({ isLocked: true });
        expect(html).not.toContain('<button');
        expect(html).not.toContain('+1');
        expect(html).toContain('не состоялось');
    });
});
