import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PurchaseSignalsView } from '@/modules/features/PurchaseSignals';
import { ReportConcurentsView } from './components/ReportConcurentsView';

/**
 * «Конкуренты» под пунктом «С какой системой работает»: то же содержимое,
 * что в карточке полей клиента, — когда на портале есть варианты или поля
 * сроков; нет ни того, ни другого — блока нет.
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

const render = (view: PurchaseSignalsView): string =>
    renderToStaticMarkup(
        createElement(ReportConcurentsView, { signals: view }),
    );

describe('«Конкуренты» в отчёте о презентации', () => {
    it('есть варианты — чипы с отмеченным выбором и подписью «необязательно»', () => {
        const html = render(
            signals({
                options: [
                    { code: 'c1', name: 'Консультант' },
                    { code: 'c2', name: 'Кодекс' },
                ],
            }),
        );

        expect(html).toContain('Конкуренты — необязательно');
        expect(html).toContain('aria-label="Конкуренты"');
        expect(html).toContain('Консультант');
        expect(html).toContain('Кодекс');
        expect(html).toContain('aria-pressed="true"');
    });

    it('есть только поля сроков — даты без чипов', () => {
        const html = render(signals({ dates: true }));

        expect(html).toContain('Оплачено до');
        expect(html).toContain('Договор до');
        expect(html).toContain('value="2027-03-01"');
        expect(html).not.toContain('aria-label="Конкуренты"');
    });

    it('ни вариантов, ни сроков — блока нет', () => {
        expect(render(signals({}))).toBe('');
    });
});
