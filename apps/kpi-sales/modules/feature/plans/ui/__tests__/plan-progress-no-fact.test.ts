import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PLAN_FACT_GAP_HINT } from '../../lib/plans.data';
import { PlanProgressNoFact } from '../PlanProgressNoFact';

/*
 * Ячейка плана без факта: «— / план · —». Грузится — скелетон и подсказка
 * «появится»; не загрузились — полоса без анимации и подсказка про
 * «Повторить». Ноля нет ни в одном случае.
 */

const render = (gap: 'pending' | 'failed'): string =>
    renderToStaticMarkup(
        createElement(PlanProgressNoFact, { plan: 20, unit: 'count', gap }),
    );

const textOf = (markup: string): string => markup.replace(/<[^>]+>/g, '');

describe('PlanProgressNoFact', () => {
    it('грузится — скелетон с анимацией и подсказка «появится»', () => {
        const markup = render('pending');
        expect(markup).toContain('animate-stage-sheen');
        expect(markup).toContain(PLAN_FACT_GAP_HINT.pending);
        expect(textOf(markup)).toBe('— / 20—');
    });

    it('не загрузились — без анимации, подсказка про «Повторить»', () => {
        const markup = render('failed');
        expect(markup).not.toContain('animate-');
        expect(markup).toContain(PLAN_FACT_GAP_HINT.failed);
        expect(textOf(markup)).not.toContain('0%');
    });
});
