import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ChecklistChoiceView } from '@workspace/theme';
import { ChecklistMultiChoice } from './ChecklistMultiChoice';

/**
 * Многозначный справочник чек-листа по черте checklistChoiceView
 * (10.12.2026): классические схемы — чипы, новые — выпадающий список.
 */
const OPTIONS = [
    { code: 'price', title: 'Дорого' },
    { code: 'time', title: 'Нет времени' },
];

const render = (
    view: ChecklistChoiceView | undefined,
    value = '',
    invalid = false,
): string =>
    renderToStaticMarkup(
        createElement(ChecklistMultiChoice, {
            fieldCode: 'op_refined_reason',
            title: 'Причина доработки',
            options: OPTIONS,
            value,
            invalid,
            onChange: () => undefined,
            view,
        }),
    );

describe('многозначный справочник чек-листа', () => {
    it('без провайдера темы — чипы, как было', () => {
        const html = render(undefined, 'price');
        expect(html).toContain('aria-pressed="true"');
        expect(html).toContain('Нет времени');
        expect(html).not.toContain('role="combobox"');
    });

    it('список: одна кнопка, выбранные названиями, варианты спрятаны', () => {
        const html = render('select', 'price');
        expect(html).toContain('role="combobox"');
        expect(html).toContain('aria-label="Причина доработки"');
        expect(html).toContain('Дорого');
        expect(html).not.toContain('Нет времени');
        expect(html).not.toContain('aria-pressed');
    });

    it('список: пусто — «Выбрать», обязательный — красная рамка', () => {
        const html = render('select', '', true);
        expect(html).toContain('Выбрать');
        expect(html).toContain('aria-invalid="true"');
        expect(html).toContain('border-destructive');
    });
});
