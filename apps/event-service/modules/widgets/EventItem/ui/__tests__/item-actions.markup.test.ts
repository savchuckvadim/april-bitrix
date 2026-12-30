import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ItemActions, type ItemActionsProps } from '../components/ItemActions';

const VARIANTS: ItemActionsProps['variant'][] = ['column', 'bar'];

const render = (props: Partial<ItemActionsProps>): string =>
    renderToStaticMarkup(
        createElement(ItemActions, {
            variant: 'column',
            isSending: false,
            message: '',
            send: () => undefined,
            cancel: () => undefined,
            ...props,
        }),
    );

const getButtons = (html: string): string[] =>
    html.match(/<button[^>]*>[^<]*<\/button>/g) ?? [];

describe.each(VARIANTS)('кнопки отчёта, вид «%s»', variant => {
    it('готово к отправке: обе кнопки доступны, причины нет', () => {
        const html = render({ variant });
        const [cancel, send] = getButtons(html);
        expect(cancel).toContain('Отмена');
        expect(send).toContain('Отправить');
        expect(html).not.toContain('disabled=""');
        expect(html).not.toContain('role="alert"');
    });

    it('идёт отправка: обе заблокированы, доли ширины те же', () => {
        const [cancel, send] = getButtons(render({ variant, isSending: true }));
        expect(cancel).toContain('disabled=""');
        expect(send).toContain('disabled=""');
        expect(send).toContain('Отправляем…');
        expect(cancel).toContain('flex-1');
        expect(send).toContain('flex-[2]');
    });

    it('отчёт не ушёл — рядом видно почему', () => {
        const html = render({ variant, message: 'Заполните: комментарий' });
        expect(html).toMatch(/role="alert"[^>]*>Заполните: комментарий</);
    });
});
