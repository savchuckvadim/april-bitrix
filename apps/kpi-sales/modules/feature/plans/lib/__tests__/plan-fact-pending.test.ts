import { describe, expect, it } from 'vitest';
import type { ReportData } from '@/modules/entities/report';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import {
    aggregateCells,
    buildPlanRatingDataset,
    buildUserAchievementCells,
    type EnabledPlanIndicator,
    type PlanAchievementRow,
} from '../plan-achievement.util';
import { buildPlanAnnotations } from '../plan-annotations.util';
import { buildPlansExcelPayload } from '../plan-excel.util';
import {
    pendingPlanFactSources,
    type PlanFactSources,
} from '../plan-fact.util';

/*
 * Факт планового показателя, чей источник ещё не готов (звонки грузятся
 * после смены ключа, запрос запланирован или упал), — null («—»), а не 0:
 * иначе «факт 0, 0 %» висел бы у звонковых показателей на месте загрузки.
 */

const CALLS_DONE: EnabledPlanIndicator = {
    code: 'calls_done',
    unit: 'count',
    factSource: 'kpi',
    factKey: 'call_done',
    defaultName: 'Звонки',
    displayName: 'Звонки',
    periodType: 'month',
};
const CALLS_OVER_30: EnabledPlanIndicator = {
    code: 'calls_over_30s',
    unit: 'count',
    factSource: 'calling',
    factKey: '30',
    defaultName: 'Звонки > 30 сек',
    displayName: 'Звонки > 30 сек',
    periodType: 'month',
};
const INDICATORS = [CALLS_DONE, CALLS_OVER_30];
const TARGETS = { calls_done: 10, calls_over_30s: 20 };
const FROM = '2026-11-01';
const TO = '2026-11-30';

const REPORT = [
    { user: { ID: '1' }, kpi: [{ action: { innerCode: 'call_done' }, count: 7 }] },
] as unknown as ReportData[];
const CALLINGS = [
    { user: { ID: '1' }, callings: [{ id: 30, count: 12 }] },
] as unknown as ReportCallingData[];

const sources = (pending?: PlanFactSources['pending']): PlanFactSources => ({
    report: REPORT,
    callings: pending?.has('calling') ? [] : CALLINGS,
    airtime: null,
    financeEmployees: [],
    pending,
});

const cellsOf = (pending?: PlanFactSources['pending']) =>
    buildUserAchievementCells(INDICATORS, TARGETS, sources(pending), 1, FROM, TO);

const rowOf = (
    userId: number,
    pending?: PlanFactSources['pending'],
): PlanAchievementRow => ({
    userId,
    userName: `Сотрудник ${userId}`,
    cells: cellsOf(pending),
});

describe('pendingPlanFactSources', () => {
    it('оба источника готовы — ожидающих нет', () => {
        expect([...pendingPlanFactSources({ kpi: true, calling: true })]).toEqual(
            [],
        );
    });

    it('звонки не готовы — ожидают звонки', () => {
        expect([
            ...pendingPlanFactSources({ kpi: true, calling: false }),
        ]).toEqual(['calling']);
    });

    it('события не готовы (вкладка «Звонки») — ожидают события', () => {
        expect([
            ...pendingPlanFactSources({ kpi: false, calling: true }),
        ]).toEqual(['kpi']);
    });
});

describe('buildUserAchievementCells — источник не готов', () => {
    it('звонки грузятся: у звонкового показателя факт и процент пустые, план есть', () => {
        const [calls, over30] = cellsOf(new Set(['calling']));
        expect(over30?.fact).toBeNull();
        expect(over30?.percent).toBeNull();
        expect(over30?.plan).not.toBeNull();
        // Показатель из событий не затронут.
        expect(calls?.fact).toBe(7);
    });

    it('звонки пришли — факт из данных, как раньше', () => {
        const [, over30] = cellsOf(new Set());
        expect(over30?.fact).toBe(12);
        expect(over30?.percent).not.toBeNull();
    });

    it('без отметки ожидания (Excel) — отсутствие сотрудника в источнике = 0, как раньше', () => {
        const cells = buildUserAchievementCells(
            INDICATORS,
            TARGETS,
            { ...sources(), callings: [] },
            1,
            FROM,
            TO,
        );
        expect(cells[1]?.fact).toBe(0);
    });
});

describe('aggregateCells — источник не готов', () => {
    it('хоть у одного сотрудника нет факта — нет и суммы, план суммируется', () => {
        const [, over30] = aggregateCells(INDICATORS, [
            rowOf(1),
            rowOf(2, new Set(['calling'])),
        ]);
        expect(over30?.fact).toBeNull();
        expect(over30?.percent).toBeNull();
        expect(over30?.plan).not.toBeNull();
    });

    it('у всех есть факт — сумма как раньше', () => {
        const [calls] = aggregateCells(INDICATORS, [rowOf(1), rowOf(1)]);
        expect(calls?.fact).toBe(14);
    });
});

describe('buildPlanRatingDataset — источник не готов', () => {
    it('показатель без факта в рейтинг не идёт (никаких «0 %»)', () => {
        const dataset = buildPlanRatingDataset(INDICATORS, [
            rowOf(1, new Set(['calling'])),
        ]);
        expect(dataset.actions.map(action => action.code)).toEqual([
            'calls_done',
        ]);
        expect(Object.keys(dataset.rows[0]?.values ?? {})).toEqual([
            'calls_done',
        ]);
    });

    it('данные пришли — показатель снова в рейтинге', () => {
        const dataset = buildPlanRatingDataset(INDICATORS, [rowOf(1)]);
        expect(dataset.actions.map(action => action.code)).toEqual([
            'calls_done',
            'calls_over_30s',
        ]);
    });
});

describe('buildPlanAnnotations — источник не готов', () => {
    it('у ячейки без факта подстроки «⌖ … %» нет', () => {
        const annotations = buildPlanAnnotations(
            'calling',
            INDICATORS,
            [rowOf(1, new Set(['calling']))],
            0.5,
        );
        expect(annotations.size).toBe(0);
    });

    it('факт пришёл — подстрока есть', () => {
        const annotations = buildPlanAnnotations(
            'calling',
            INDICATORS,
            [rowOf(1)],
            0.5,
        );
        expect(annotations.get('1:30')?.text).toContain('⌖');
    });
});

describe('buildPlansExcelPayload — ячейка без факта', () => {
    it('процент пустой, факт — число по контракту бэка', () => {
        const payload = buildPlansExcelPayload(
            INDICATORS,
            [rowOf(1, new Set(['calling']))],
            [],
            false,
        );
        const cell = payload?.rows[0]?.cells[1];
        expect(cell?.percent).toBeNull();
        expect(typeof cell?.fact).toBe('number');
    });
});
