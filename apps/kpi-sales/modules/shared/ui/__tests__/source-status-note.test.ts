import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SourceStatusNote } from '../SourceStatusNote';

/*
 * Место блока отчёта без данных: «грузится» — спиннер и текст; «не
 * загрузились» — только текст, без спиннера (запрос сам не повторяется).
 * Ожидание затянулось — подсказка внутри блока, а не на весь экран.
 */

const HINT = ['Отчёт ещё считается.', 'Можно сузить период.'];

const render = (
    status: 'pending' | 'failed',
    pendingHint?: readonly string[],
): string =>
    renderToStaticMarkup(
        createElement(SourceStatusNote, {
            status,
            pendingText: 'Загружаем статистику звонков…',
            failedText: 'Статистика звонков не загрузилась.',
            pendingHint,
        }),
    );

describe('SourceStatusNote', () => {
    it('грузится — спиннер и текст загрузки', () => {
        const markup = render('pending');
        expect(markup).toContain('Загружаем статистику звонков…');
        expect(markup).toContain('animate-spin');
    });

    it('не загрузились — текст без спиннера', () => {
        const markup = render('failed');
        expect(markup).toContain('Статистика звонков не загрузилась.');
        expect(markup).not.toContain('Загружаем');
        expect(markup).not.toContain('animate-spin');
    });

    it('ожидание затянулось — подсказка под текстом загрузки', () => {
        const markup = render('pending', HINT);
        expect(markup).toContain('Загружаем статистику звонков…');
        expect(markup).toContain('Отчёт ещё считается.');
        expect(markup).toContain('Можно сузить период.');
    });

    it('подсказки нет — только текст загрузки', () => {
        expect(render('pending')).not.toContain('Отчёт ещё считается.');
    });

    it('не загрузились — подсказка ожидания не показывается', () => {
        expect(render('failed', HINT)).not.toContain('Отчёт ещё считается.');
    });
});
