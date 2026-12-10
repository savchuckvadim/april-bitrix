import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import {
    InterlocutorFieldView,
    type InterlocutorFieldViewProps,
} from './components/InterlocutorFieldView';

/**
 * «Собеседник»: контакт с должностью — строкой «Имя · Должность» с «✎»,
 * без должности или без контакта — поле «Должность»; у контакта — кнопка
 * открыть его в Битриксе, без контакта — «+ контакт».
 */
const item = checkPresentationData.find(
    entry => entry.code === 'op_pres_interlocutor_post',
)!;

const render = (over: Partial<InterlocutorFieldViewProps>): string =>
    renderToStaticMarkup(
        createElement(InterlocutorFieldView, {
            item,
            fieldId: 'f-post',
            value: '',
            isMissing: false,
            onChange: () => undefined,
            contact: null,
            onCreateContact: () => undefined,
            ...over,
        }),
    );

describe('«Собеседник»', () => {
    it('контакт с должностью — строка «Имя · Должность», правка и карточка', () => {
        const html = render({
            contact: { name: 'Иван Петров', post: 'Главбух' },
            onOpenContact: () => undefined,
        });

        expect(html).toContain('Иван Петров');
        expect(html).toContain('Главбух');
        expect(html).toContain('Изменить должность в отчёте');
        expect(html).toContain('Открыть контакт в Битриксе');
        expect(html).not.toContain('<textarea');
    });

    it('в отчёте своя должность — поле с ней, а не строка контакта', () => {
        const html = render({
            contact: { name: 'Иван Петров', post: 'Главбух' },
            value: 'Директор',
            onOpenContact: () => undefined,
        });

        expect(html).toContain('>Директор</textarea>');
        expect(html).not.toContain('Изменить должность в отчёте');
    });

    it('контакт без должности — поле «Должность» и кнопка карточки', () => {
        const html = render({
            contact: { name: 'Иван Петров', post: '' },
            onOpenContact: () => undefined,
        });

        expect(html).toContain('placeholder="Должность · Иван Петров"');
        expect(html).toContain('Открыть контакт в Битриксе');
        expect(html).not.toContain('>контакт</button>');
    });

    it('контакта нет — поле «Должность» и «+ контакт»', () => {
        const html = render({});

        expect(html).toContain('>Собеседник</label>');
        expect(html).toContain('placeholder="Должность"');
        expect(html).toContain('контакт</button>');
        expect(html).not.toContain('Открыть контакт в Битриксе');
    });
});
