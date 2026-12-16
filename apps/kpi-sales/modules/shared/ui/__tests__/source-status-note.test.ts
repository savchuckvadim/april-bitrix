import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SourceStatusNote } from '../SourceStatusNote';

/*
 * Место блока отчёта без данных: «грузится» — спиннер и текст; «не
 * загрузились» — только текст, без спиннера (запрос сам не повторяется).
 */

const render = (status: 'pending' | 'failed'): string =>
    renderToStaticMarkup(
        createElement(SourceStatusNote, {
            status,
            pendingText: 'Загружаем статистику звонков…',
            failedText: 'Статистика звонков не загрузилась.',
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
});
