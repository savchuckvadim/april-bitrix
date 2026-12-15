import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ReportColumnHeaderLabel } from '../ui/ReportColumnHeaderLabel';

/*
 * Шапка колонки в компактном виде: на экране — иконка или короткое
 * название, экранный диктор читает полное название колонки.
 */

const render = (props: Parameters<typeof ReportColumnHeaderLabel>[0]): string =>
    renderToStaticMarkup(createElement(ReportColumnHeaderLabel, props));

describe('ReportColumnHeaderLabel', () => {
    it('иконка: сама скрыта от диктора, полное название — для него', () => {
        const markup = render({
            label: 'Факт',
            fullName: 'Звонок совершен',
            icon: 'call',
            withText: false,
        });
        expect(markup).toContain('<svg');
        expect(markup).toContain('aria-hidden="true"');
        expect(markup).toContain(
            '<span class="sr-only">Звонок совершен</span>',
        );
        expect(markup).not.toContain('>Факт<');
    });

    it('бакет звонков: иконка и короткий текст рядом', () => {
        const markup = render({
            label: '> 30 с',
            fullName: 'Звонки > 30 сек',
            icon: 'duration',
            withText: true,
        });
        expect(markup).toContain('&gt; 30 с</span>');
        expect(markup).toContain(
            '<span class="sr-only">Звонки &gt; 30 сек</span>',
        );
    });

    it('короткое название: на экране оно, диктору — полное', () => {
        const markup = render({
            label: 'Факт',
            fullName: 'Звонок совершен',
            icon: null,
            withText: false,
        });
        expect(markup).toContain('<span aria-hidden="true">Факт</span>');
        expect(markup).toContain(
            '<span class="sr-only">Звонок совершен</span>',
        );
    });

    it('своё название портала — просто текст, без повтора', () => {
        expect(
            render({
                label: 'Встречи',
                fullName: 'Встречи',
                icon: null,
                withText: false,
            }),
        ).toBe('Встречи');
    });
});
