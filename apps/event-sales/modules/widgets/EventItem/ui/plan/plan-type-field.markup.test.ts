import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlanTypeView } from '@workspace/theme';
import { EV_PLAN_CODE, type EventPlanCall } from '@/modules/entities/EventPlan';
import { PlanTypeField } from './PlanTypeField';

/**
 * Выбор типа планируемого события по черте темы planTypeView (10.12.2026):
 * классические схемы — радио с иконками, «Битрикс» — плитки без иконок,
 * «Белая» — выпадающий список.
 */
const ITEMS: EventPlanCall[] = [
    { id: 1, code: EV_PLAN_CODE.WARM, name: 'Звонок' },
    { id: 2, code: EV_PLAN_CODE.PRESENTATION, name: 'Презентация' },
];

const render = (view?: PlanTypeView, value?: string): string =>
    renderToStaticMarkup(
        createElement(PlanTypeField, {
            items: ITEMS,
            value,
            onChange: () => undefined,
            view,
        }),
    );

const count = (html: string, pattern: RegExp): number =>
    (html.match(pattern) ?? []).length;

describe('выбор типа планируемого события', () => {
    it('без провайдера темы — радио с иконками, как было', () => {
        const html = render(undefined, '1');
        expect(count(html, /<svg/g)).toBeGreaterThanOrEqual(ITEMS.length);
        expect(html).toContain('Тип события');
    });

    it('кнопки: плитки без иконок, выбранная залита', () => {
        const html = render('buttons', '2');
        expect(count(html, /<svg/g)).toBe(0);
        expect(count(html, /role="radio"/g)).toBe(ITEMS.length);
        const selected = html.match(
            /<button[^>]*aria-checked="true"[^>]*>([^<]*)<\/button>/,
        );
        expect(selected?.[1]).toBe('Презентация');
        expect(selected?.[0]).toContain('bg-primary');
        expect(html).toContain('Тип события');
    });

    it('кнопки: в Tab-порядке одна плитка — выбранная, без выбора первая', () => {
        const selected = render('buttons', '2');
        expect(count(selected, /tabindex="0"/g)).toBe(1);
        expect(selected).toMatch(/tabindex="0"[^>]*>Презентация</);
        const none = render('buttons');
        expect(count(none, /tabindex="0"/g)).toBe(1);
        expect(none).toMatch(/tabindex="0"[^>]*>Звонок</);
        expect(count(none, /tabindex="-1"/g)).toBe(ITEMS.length - 1);
    });

    it('список: «Не выбран», пока тип не задан', () => {
        const html = render('select');
        expect(html).toContain('Не выбран');
        expect(html).toContain('Тип события');
    });
});
