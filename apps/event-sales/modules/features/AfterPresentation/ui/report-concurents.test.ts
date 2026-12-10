import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PurchaseSignalsView } from '@/modules/features/PurchaseSignals';
import {
    ReportConcurentDatesView,
    ReportConcurentsChoiceView,
} from './components/ReportConcurentsView';

/**
 * «Конкуренты» в правом верхнем блоке отчёта: выбор (чипы или выпадающий
 * список по черте темы) и сроки конкурента одной строкой; нет полей на
 * портале — нет и строки.
 */
const signals = (over: {
    options?: { code: string; name: string }[];
    dates?: boolean;
}): PurchaseSignalsView => {
    const options = over.options ?? [];
    const concurentDates = over.dates
        ? [
              {
                  code: 'op_concurent_pay_date' as const,
                  label: 'Оплачено до',
                  value: '',
                  wide: false,
                  setValue: () => undefined,
              },
              {
                  code: 'op_concurent_contract_date' as const,
                  label: 'Договор до',
                  value: '2027-03-01',
                  wide: false,
                  setValue: () => undefined,
              },
          ]
        : [];
    return {
        hasConcurents: options.length > 0 || concurentDates.length > 0,
        hasContract: false,
        concurentDates,
        contractDates: [],
        concurents: {
            options,
            selected: options.slice(0, 1).map(option => option.code),
            isSaving: false,
            toggle: () => undefined,
        },
        error: null,
    };
};

const renderChoice = (
    view: PurchaseSignalsView,
    mode: 'chips' | 'select' = 'chips',
): string =>
    renderToStaticMarkup(
        createElement(ReportConcurentsChoiceView, {
            signals: view,
            view: mode,
        }),
    );

const renderDates = (view: PurchaseSignalsView): string =>
    renderToStaticMarkup(
        createElement(ReportConcurentDatesView, { signals: view }),
    );

const WITH_OPTIONS = signals({
    options: [
        { code: 'c1', name: 'Консультант' },
        { code: 'c2', name: 'Кодекс' },
    ],
});

describe('«Конкуренты» в отчёте о презентации', () => {
    it('классическая схема — чипы с отмеченным выбором и подписью слева', () => {
        const html = renderChoice(WITH_OPTIONS);

        expect(html).toContain('>Конкуренты<');
        expect(html).toContain('aria-label="Конкуренты"');
        expect(html).toContain('Консультант');
        expect(html).toContain('Кодекс');
        expect(html).toContain('aria-pressed="true"');
        expect(html).not.toContain('необязательно');
    });

    it('новая схема — выпадающий множественный выбор с выбранными в кнопке', () => {
        const html = renderChoice(WITH_OPTIONS, 'select');

        expect(html).toContain('role="combobox"');
        expect(html).toContain('Консультант');
        expect(html).not.toContain('aria-pressed');
    });

    it('вариантов нет — строки конкурентов нет', () => {
        expect(renderChoice(signals({ dates: true }))).toBe('');
    });

    it('сроки — «Оплачено до» и «Договор до» в одну строку', () => {
        const html = renderDates(signals({ dates: true }));

        expect(html).toContain('Оплачено до');
        expect(html).toContain('Договор до');
        expect(html).toContain('value="2027-03-01"');
        expect(html).not.toContain('aria-label="Конкуренты"');
    });

    it('полей сроков нет — строки сроков нет', () => {
        expect(renderDates(WITH_OPTIONS)).toBe('');
    });
});
