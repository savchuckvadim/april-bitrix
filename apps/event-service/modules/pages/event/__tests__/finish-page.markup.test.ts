import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { setupStore } from '@/modules/app/model/store';
import FinishPage from '../FinishPage';

const opened = vi.hoisted(() => ({ place: '' }));

vi.mock('@/modules/app/lib/placement/opened-place', () => ({
    getOpenedPlace: () => opened.place,
}));

const render = (place: string): string => {
    opened.place = place;
    return renderToStaticMarkup(
        createElement(Provider, {
            store: setupStore(),
            children: createElement(FinishPage),
        }),
    );
};

const getButtons = (html: string): string[] =>
    [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, content]) =>
        content.replace(/<[^>]+>/g, ''),
    );

describe('экран «Готово»', () => {
    it('слова об отправке и прежние действия', () => {
        const html = render('CRM_COMPANY_DETAIL_TAB');
        expect(html).toContain('Отчёт отправлен');
        expect(getButtons(html)).toEqual([
            'К сделкам',
            'К компаниям',
            'К задачам',
            'Создать событие',
        ]);
    });

    it('карточка звонка — слова есть, кнопок нет', () => {
        const html = render('CALL_CARD');
        expect(html).toContain('Отчёт отправлен');
        expect(getButtons(html)).toEqual([]);
    });
});
