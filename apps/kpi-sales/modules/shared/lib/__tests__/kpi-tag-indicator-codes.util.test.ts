import { describe, expect, it } from 'vitest';
import {
    isKpiDetailCode,
    isKpiTagIndicatorCode,
    kpiTagIndicatorColumnCodes,
} from '../kpi-tag-indicator-codes.util';

/*
 * Колонки автоматических признаков: «Взято в работу» (с разрезом бюджет /
 * коммерсы) и «На решение» — детализация отчёта, как подколонки.
 */

describe('коды колонок автоматических признаков', () => {
    it.each([
        'taken_to_work',
        'taken_to_work__ct__state',
        'taken_to_work__ct__commerc',
        'sent_to_decision',
    ])('%s — колонка признака и детализация', code => {
        expect(isKpiTagIndicatorCode(code)).toBe(true);
        expect(isKpiDetailCode(code)).toBe(true);
    });

    it.each(['call_done', 'tasks_overdue', 'call_in_progress_plan'])(
        '%s — обычная колонка',
        code => {
            expect(isKpiTagIndicatorCode(code)).toBe(false);
            expect(isKpiDetailCode(code)).toBe(false);
        },
    );

    it('подколонка признака — детализация, но не колонка признака', () => {
        expect(isKpiTagIndicatorCode('call_done__tag__taken_to_work')).toBe(false);
        expect(isKpiDetailCode('call_done__tag__taken_to_work')).toBe(true);
    });

    it('коды колонок признака: «Взято в работу» — с корзинами, «На решение» — одна', () => {
        expect(kpiTagIndicatorColumnCodes('taken_to_work')).toEqual([
            'taken_to_work',
            'taken_to_work__ct__state',
            'taken_to_work__ct__commerc',
        ]);
        expect(kpiTagIndicatorColumnCodes('sent_to_decision')).toEqual(['sent_to_decision']);
    });
});
