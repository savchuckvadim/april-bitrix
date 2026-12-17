import { describe, expect, it } from 'vitest';
import { summaryChartKpis } from '../lib/chart-series.util';
import { breakdownShadeFactor, shadeColor } from '../lib/color-shade';
import { NEUTRAL_ACTION_COLOR, colorOfAction } from '../lib/colors';

/*
 * Подколонки и «Просрочено (задачи)» в цветах и графиках: подколонка —
 * оттенок цвета своей базы (прозрачнее; разрез по типу клиента — ещё
 * прозрачнее), у «Просрочено (задачи)» свой цвет. В среде node токенов
 * темы нет — цвета из словаря.
 */

const alphaOf = (color: string): number => Number(/,\s*([\d.]+)\)$/.exec(color)?.[1]);
const rgbOf = (color: string): string => color.replace(/,\s*[\d.]+\)$/, '').replace('rgba', '');

describe('shadeColor', () => {
    it('умножает непрозрачность rgba и rgb', () => {
        expect(shadeColor('rgba(30, 144, 255, 1)', 0.5)).toBe('rgba(30, 144, 255, 0.5)');
        expect(shadeColor('rgba(120, 180, 220, 0.76)', 0.5)).toBe('rgba(120, 180, 220, 0.38)');
        expect(shadeColor('rgb(255, 0, 140)', 0.7)).toBe('rgba(255, 0, 140, 0.7)');
    });

    it('доля 1 и чужой формат — цвет как есть', () => {
        expect(shadeColor('rgba(30, 144, 255, 1)', 1)).toBe('rgba(30, 144, 255, 1)');
        expect(shadeColor('#ff0000', 0.5)).toBe('#ff0000');
    });
});

describe('breakdownShadeFactor', () => {
    it('признак светлее базы, разрез ещё светлее, разрез признака — светлее всех', () => {
        const tag = breakdownShadeFactor('call_done__tag__taken_to_work');
        const state = breakdownShadeFactor('call_done__ct__state');
        const tagState = breakdownShadeFactor('call_done__tag__taken_to_work__ct__state');
        expect(breakdownShadeFactor('call_done')).toBe(1);
        expect(tag).toBeLessThan(1);
        expect(state).toBeLessThan(tag);
        expect(tagState).toBeLessThan(state);
    });

    it('корзины одного разреза различаются', () => {
        const factors = ['state', 'commerc', 'other'].map(bucket =>
            breakdownShadeFactor(`call_done__ct__${bucket}`),
        );
        expect(new Set(factors).size).toBe(3);
    });

    it('«тип не задан» — оттенок как у «прочих», на месте которых стоит', () => {
        expect(breakdownShadeFactor('call_done__ct__unset')).toBe(
            breakdownShadeFactor('call_done__ct__other'),
        );
        expect(breakdownShadeFactor('call_done__ct__unset')).toBeLessThan(1);
    });
});

describe('colorOfAction — подколонки и «Просрочено (задачи)»', () => {
    it('подколонка — тот же цвет, что у базы, но прозрачнее', () => {
        const base = colorOfAction('presentation_done');
        const sub = colorOfAction('presentation_done__tag__law_forum');
        expect(rgbOf(sub)).toBe(rgbOf(base));
        expect(alphaOf(sub)).toBeLessThan(alphaOf(base));
    });

    it('разрез светлее подколонки признака', () => {
        const tag = colorOfAction('call_done__tag__taken_to_work');
        const split = colorOfAction('call_done__tag__taken_to_work__ct__state');
        expect(rgbOf(split)).toBe(rgbOf(tag));
        expect(alphaOf(split)).toBeLessThan(alphaOf(tag));
    });

    it('подколонка неизвестной базы — оттенок нейтрального', () => {
        expect(rgbOf(colorOfAction('something_new__ct__state'))).toBe(rgbOf(NEUTRAL_ACTION_COLOR));
    });

    it('«Просрочено (задачи)» — свой цвет, не нейтральный и не цвет отказа', () => {
        const overdue = colorOfAction('tasks_overdue');
        expect(overdue).not.toBe(NEUTRAL_ACTION_COLOR);
        expect(overdue).not.toBe(colorOfAction('ev_fail_done'));
    });
});

describe('summaryChartKpis — серии сводных графиков', () => {
    const kpi = (innerCode: string) => ({ action: { innerCode } });

    it('подколонки убраны, «Просрочено (задачи)» и обычные — в том же порядке', () => {
        const kpis = [
            kpi('call_done'),
            kpi('call_done__tag__taken_to_work'),
            kpi('call_done__tag__taken_to_work__ct__state'),
            kpi('presentation_done'),
            kpi('presentation_done__ct__other'),
            kpi('tasks_overdue'),
        ];
        expect(summaryChartKpis(kpis).map(item => item.action.innerCode)).toEqual([
            'call_done',
            'presentation_done',
            'tasks_overdue',
        ]);
    });

    it('колонки «Взято в работу» и «На решение» — детализация, в сводных графиках их нет', () => {
        const kpis = [
            kpi('call_done'),
            kpi('taken_to_work'),
            kpi('taken_to_work__ct__state'),
            kpi('sent_to_decision'),
        ];
        expect(summaryChartKpis(kpis).map(item => item.action.innerCode)).toEqual([
            'call_done',
        ]);
    });
});

describe('colorOfAction — колонки автоматических признаков', () => {
    it('свои цвета; корзина разреза — оттенок «Взято в работу»', () => {
        const taken = colorOfAction('taken_to_work');
        expect(taken).not.toBe(NEUTRAL_ACTION_COLOR);
        expect(colorOfAction('sent_to_decision')).not.toBe(NEUTRAL_ACTION_COLOR);
        expect(colorOfAction('sent_to_decision')).not.toBe(taken);
        const budget = colorOfAction('taken_to_work__ct__state');
        expect(rgbOf(budget)).toBe(rgbOf(taken));
        expect(alphaOf(budget)).toBeLessThan(alphaOf(taken));
    });
});
