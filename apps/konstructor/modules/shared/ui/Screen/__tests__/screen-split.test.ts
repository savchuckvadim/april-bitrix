import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScreenSplit } from '../ScreenSplit';

const render = () =>
    renderToStaticMarkup(
        createElement(ScreenSplit, {
            aside: createElement('div', null, 'итог'),
            children: createElement('div', null, 'экран'),
        }),
    );

/** Класс колонки итога из разметки; атрибут в HTML экранирует «&», возвращаем как в исходнике. */
const asideClass = (html: string): string => (/<aside class="([^"]*)"/.exec(html)?.[1] ?? '').replace(/&amp;/g, '&');

describe('колонка итога ScreenSplit', () => {
    it('липнет под степпером и не выше окна: высота ограничена, прокрутка внутри колонки', () => {
        const classes = asideClass(render()).split(' ');
        expect(classes).toEqual(
            expect.arrayContaining([
                'lg:sticky',
                'lg:top-16',
                'lg:max-h-[calc(100vh_-_var(--spacing)*20)]',
                'lg:overflow-y-auto',
            ]),
        );
    });

    it('низ карточки с кнопкой липнет к низу колонки', () => {
        const classes = asideClass(render()).split(' ');
        expect(classes).toEqual(
            expect.arrayContaining([
                'lg:[&_[data-slot=card-footer]]:sticky',
                'lg:[&_[data-slot=card-footer]]:bottom-1',
                'lg:[&_[data-slot=card-footer]]:bg-card',
            ]),
        );
    });

    it('ограничение действует от lg: на узком экране итог стоит под основным без прокрутки', () => {
        const classes = asideClass(render()).split(' ');
        expect(classes).not.toContain('overflow-y-auto');
        expect(classes).not.toContain('sticky');
        expect(classes.filter(name => name.startsWith('max-h'))).toEqual([]);
    });

    it('содержимое колонок на месте', () => {
        const html = render();
        expect(html).toContain('итог');
        expect(html).toContain('экран');
    });
});
