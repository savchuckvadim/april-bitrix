import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlanAchievementCell } from '../../lib/plan-achievement.util';
import { READY_PLANS_GAP_TEXT } from '../../lib/plans-by-day.texts';
import { PlanProgressCell } from '../PlanProgressCell';

/*
 * Ячейка плана, когда числа плана нет. Не задан — «/ план не задан».
 * Готовые планы не загрузились — «—» без анимации и «планы не
 * загрузились» с подсказкой, что сделать (как SourceStatusNote у хвостов
 * отчёта). Ещё грузятся — скелетон.
 */

const render = (cell: PlanAchievementCell): string =>
    renderToStaticMarkup(
        createElement(PlanProgressCell, { cell, unit: 'count', expected: 0.5 }),
    );

const textOf = (markup: string): string => markup.replace(/<[^>]+>/g, '');

const cell = (patch: Partial<PlanAchievementCell>): PlanAchievementCell => ({
    code: 'calls_done',
    plan: null,
    fact: 12,
    percent: null,
    ...patch,
});

describe('PlanProgressCell без плана', () => {
    it('не задан — «план не задан»', () => {
        expect(textOf(render(cell({})))).toContain('план не задан');
    });

    it('не загрузились — «планы не загрузились», «—», без анимации и без «не задан»', () => {
        const markup = render(cell({ planGap: 'failed' }));
        expect(textOf(markup)).toContain(READY_PLANS_GAP_TEXT.failed.label);
        expect(textOf(markup)).toContain('12 / —');
        expect(markup).toContain(READY_PLANS_GAP_TEXT.failed.hint);
        expect(markup).not.toContain('animate-');
        expect(textOf(markup)).not.toContain('план не задан');
    });

    it('грузятся — скелетон, без «не задан»', () => {
        const markup = render(cell({ planGap: 'loading' }));
        expect(markup).toContain('animate-stage-sheen');
        expect(markup).toContain(READY_PLANS_GAP_TEXT.loading.hint);
        expect(textOf(markup)).not.toContain('план не задан');
    });
});
