import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// «Конкуренты» берут поля клиента из стора; здесь важно только их место.
vi.mock('./components/ReportConcurents', () => ({
    ReportConcurents: () => 'КОНКУРЕНТЫ-ЗАГЛУШКА',
}));

import { checkPresentationData } from '../data/check-presentation';
import { PRESENTATION_REPORT_TEXT } from '../data/presentation-report.texts';
import { EMPTY_DESIRE } from '../lib/check-presentation.desire';
import type { PresentationReportView } from '../lib/hooks/use-presentation-report';
import { PresentationReportColumns } from './components/PresentationReportColumns';

/**
 * Разметка формы отчёта на странице (04.12.2026): две независимые колонки
 * на широкой раскладке, на узкой — один столбик по CSS `order`, и при этом
 * ОДИН набор полей на обе раскладки.
 */
const DATE = PRESENTATION_REPORT_TEXT.saleDateTitle;

const LEFT = [
    'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
    DATE,
    'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ',
    'РЕАКЦИЯ НА ЦЕНУ',
    'О ЧЁМ ДОГОВОРИЛИСЬ',
];
const RIGHT = [
    'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
    'КОНКУРЕНТЫ-ЗАГЛУШКА',
    'КОМПЛЕКТ И ЦЕНА',
    'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
    'ПЛАНЫ ПО КОМПАНИИ',
];

const view: PresentationReportView = {
    fieldId: id => `f-${id}`,
    items: checkPresentationData,
    answers: {},
    desireOf: () => EMPTY_DESIRE,
    missingIds: [],
    isSaving: false,
    persistError: null,
    setAnswer: () => undefined,
    setDesireChoice: () => undefined,
    setDesireReason: () => undefined,
};

const html = renderToStaticMarkup(
    createElement(PresentationReportColumns, { view }),
);

const count = (pattern: RegExp): number => (html.match(pattern) ?? []).length;

/** Разметка колонки: от её обёртки до следующей колонки (или до конца). */
const columnHtml = (id: number): string => {
    const start = html.indexOf(`data-report-column="${id}"`);
    const next = html.indexOf(`data-report-column="${id + 1}"`);
    return html.slice(start, next < 0 ? undefined : next);
};

/** Позиции текстов в разметке колонки: все есть и идут по порядку. */
const expectInOrder = (segment: string, texts: readonly string[]): void => {
    const positions = texts.map(text => segment.indexOf(text));
    expect(positions.every(position => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
};

describe('форма отчёта на странице — две колонки', () => {
    it('две колонки, у каждой свои пункты по порядку', () => {
        expect(count(/data-report-column=/g)).toBe(2);

        const left = columnHtml(1);
        const right = columnHtml(2);
        expectInOrder(left, LEFT);
        expectInOrder(right, RIGHT);
        for (const title of RIGHT) expect(left).not.toContain(title);
        for (const title of LEFT) expect(right).not.toContain(title);
    });

    it('узкая раскладка — порядок шаблона по CSS order, дата после первого', () => {
        const byOrder = html
            .split('style="order:')
            .slice(1)
            .map(chunk => ({
                order: Number.parseInt(chunk, 10),
                title:
                    [...LEFT, ...RIGHT].find(text => chunk.includes(text)) ??
                    '',
            }))
            .sort((a, b) => a.order - b.order)
            .map(entry => entry.title);

        expect(byOrder).toEqual([
            'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
            DATE,
            'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
            'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ',
            'КОМПЛЕКТ И ЦЕНА',
            'РЕАКЦИЯ НА ЦЕНУ',
            'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
            'О ЧЁМ ДОГОВОРИЛИСЬ',
            'ПЛАНЫ ПО КОМПАНИИ',
        ]);
    });

    it('форма одна на обе раскладки: поле каждого пункта — ровно одно', () => {
        for (const item of checkPresentationData) {
            expect(count(new RegExp(`id="f-${item.id}"`, 'g'))).toBe(1);
        }
        // Семь текстовых пунктов и причина «Желания»; одна дата; один
        // переключатель «Хочу / Не хочу / Не выяснил».
        expect(count(/<textarea/g)).toBe(8);
        expect(count(/type="date"/g)).toBe(1);
        expect(count(/role="radio"/g)).toBe(3);
        expect(count(/КОНКУРЕНТЫ-ЗАГЛУШКА/g)).toBe(1);
    });
});
