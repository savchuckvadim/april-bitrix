import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { ReportBlockState } from '../blocks/ReportBlockState';

/*
 * Место блока тела отчёта без цифр: «считаем…» с каркасом таблицы и (при
 * долгом расчёте) подсказкой внутри блока — не на весь экран; «не
 * загрузилось» без спиннера и каркаса; «нет данных».
 */

const SKELETON = createElement('table', { 'data-skeleton': 'yes' });

const render = (
    view: 'pending' | 'failed' | 'empty',
    isLongWait = false,
): string =>
    renderToStaticMarkup(
        createElement(ReportBlockState, {
            view,
            pendingText: REPORT_BLOCKS_TEXT.eventsPending,
            failedText: REPORT_BLOCKS_TEXT.eventsFailed,
            isLongWait,
            skeleton: SKELETON,
        }),
    );

describe('ReportBlockState', () => {
    it('считаем — текст загрузки и каркас таблицы', () => {
        const markup = render('pending');
        expect(markup).toContain('Считаем события…');
        expect(markup).toContain('data-skeleton="yes"');
        expect(markup).not.toContain(REPORT_BLOCKS_TEXT.longWait[0]);
    });

    it('расчёт затянулся — подсказка «ещё считается» внутри блока', () => {
        const markup = render('pending', true);
        expect(markup).toContain('Считаем события…');
        for (const line of REPORT_BLOCKS_TEXT.longWait) {
            expect(markup).toContain(line);
        }
    });

    it('не загрузилось — текст про «Повторить», без спиннера и каркаса', () => {
        const markup = render('failed');
        expect(markup).toContain(REPORT_BLOCKS_TEXT.eventsFailed);
        expect(markup).not.toContain('animate-spin');
        expect(markup).not.toContain('data-skeleton');
    });

    it('ответ пустой — «нет данных»', () => {
        const markup = render('empty');
        expect(markup).toContain(REPORT_BLOCKS_TEXT.empty);
        expect(markup).not.toContain('data-skeleton');
    });
});
