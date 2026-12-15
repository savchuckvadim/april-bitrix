import { describe, expect, it } from 'vitest';
import {
    isKpiBreakdownCode,
    kpiBreakdownBaseCode,
    kpiBreakdownBucketOf,
    kpiBreakdownTagOf,
    kpiClientTypeBuckets,
    kpiClientTypeColumnCode,
    kpiTagColumnCode,
} from '../kpi-breakdown-codes.util';

/*
 * Коды подколонок отчёта: `<база>__tag__<признак>`, `<база>__ct__<корзина>`
 * и `<база>__tag__<признак>__ct__<корзина>` — разбираются обратно
 * однозначно (как у бэка).
 */

describe('коды подколонок', () => {
    it.each([
        'presentation_done__tag__law_forum',
        'call_done__ct__state',
        'call_done__tag__taken_to_work__ct__commerc',
        'result_communication_done__ct__other',
    ])('%s — подколонка', code => {
        expect(isKpiBreakdownCode(code)).toBe(true);
    });

    it.each(['call_done', 'tasks_overdue', 'result_communication_plan', 'ev_supply_done', ''])(
        '%s — обычная колонка',
        code => {
            expect(isKpiBreakdownCode(code)).toBe(false);
        },
    );

    it('база — код до первого разделителя; у обычной колонки — сам код', () => {
        expect(kpiBreakdownBaseCode('presentation_done__tag__law_forum')).toBe('presentation_done');
        expect(kpiBreakdownBaseCode('call_done__ct__state')).toBe('call_done');
        expect(kpiBreakdownBaseCode('call_done__tag__taken_to_work__ct__state')).toBe('call_done');
        expect(kpiBreakdownBaseCode('call_in_progress_done')).toBe('call_in_progress_done');
    });

    it('признак — между __tag__ и __ct__ (или концом)', () => {
        expect(kpiBreakdownTagOf('presentation_done__tag__law_forum')).toBe('law_forum');
        expect(kpiBreakdownTagOf('call_done__tag__taken_to_work__ct__state')).toBe('taken_to_work');
        expect(kpiBreakdownTagOf('call_done__ct__state')).toBeNull();
        expect(kpiBreakdownTagOf('call_done__tag__')).toBeNull();
    });

    it('корзина — после последнего __ct__, чужая — null', () => {
        expect(kpiBreakdownBucketOf('call_done__ct__state')).toBe('state');
        expect(kpiBreakdownBucketOf('call_done__tag__taken_to_work__ct__other')).toBe('other');
        expect(kpiBreakdownBucketOf('call_done__tag__law_forum')).toBeNull();
        expect(kpiBreakdownBucketOf('call_done__ct__unknown')).toBeNull();
    });

    it('сборка кодов совпадает с разбором', () => {
        const tag = kpiTagColumnCode('call_done', 'taken_to_work');
        expect(tag).toBe('call_done__tag__taken_to_work');
        const split = kpiClientTypeColumnCode(tag, 'commerc');
        expect(split).toBe('call_done__tag__taken_to_work__ct__commerc');
        expect(kpiBreakdownBaseCode(split)).toBe('call_done');
        expect(kpiBreakdownTagOf(split)).toBe('taken_to_work');
        expect(kpiBreakdownBucketOf(split)).toBe('commerc');
    });
});

describe('«тип не задан» (ИП, физлица, адвокаты — в коммерцию)', () => {
    it('подколонка __ct__unset разбирается как корзина, база и признак — как у остальных', () => {
        expect(kpiBreakdownBucketOf('call_done__ct__unset')).toBe('unset');
        expect(kpiBreakdownBucketOf('call_done__tag__taken_to_work__ct__unset')).toBe('unset');
        expect(kpiBreakdownBaseCode('call_done__ct__unset')).toBe('call_done');
        expect(isKpiBreakdownCode('call_done__ct__unset')).toBe(true);
    });

    it('корзины разреза по настройке портала, как у бэка', () => {
        expect(kpiClientTypeBuckets(false)).toEqual(['state', 'commerc', 'other']);
        expect(kpiClientTypeBuckets(true)).toEqual(['state', 'commerc', 'unset']);
    });
});
