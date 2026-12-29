import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { BXUser } from '@workspace/bx';
import { describe, expect, it } from 'vitest';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import FinishPage from '../FinishPage';

const render = (mode: APP_DISPLAY_MODE): string => {
    const store = setupStore();
    store.dispatch(
        appActions.setAppData({
            domain: 'test.example.com',
            user: { ID: 7 } as BXUser,
            company: null,
            deal: null,
            task: null,
            placement: { placement: 'COMPANY', options: { ID: 77 } },
            display: { mode, isDetailTab: false },
        }),
    );
    return renderToStaticMarkup(
        createElement(Provider, {
            store,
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
        const html = render(APP_DISPLAY_MODE.ENTITY_CARD);
        expect(html).toContain('Отчёт отправлен');
        expect(getButtons(html)).toEqual([
            'К сделкам',
            'К компаниям',
            'К задачам',
            'Создать событие',
        ]);
    });

    it('карточка звонка — слова есть, кнопок нет', () => {
        const html = render(APP_DISPLAY_MODE.CALL_CARD);
        expect(html).toContain('Отчёт отправлен');
        expect(getButtons(html)).toEqual([]);
    });
});
