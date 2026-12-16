import { describe, expect, it } from 'vitest';
import { userPlanFactSources } from '../user-plan-sources.util';

/*
 * Какие источники фактов читают планы сотрудника: только показатели, где
 * ему задан план больше нуля (как у плиток страницы сотрудника).
 */

const INDICATORS = [
    { code: 'calls_done', factSource: 'kpi' },
    { code: 'calls_over_30s', factSource: 'calling' },
] as const;

describe('userPlanFactSources', () => {
    it('план по звонковому показателю задан — нужны звонки', () => {
        expect([
            ...userPlanFactSources(INDICATORS, { calls_over_30s: 20 }),
        ]).toEqual(['calling']);
    });

    it('показатель на портале есть, а плана у сотрудника нет — звонки не нужны', () => {
        expect([
            ...userPlanFactSources(INDICATORS, { calls_done: 10 }),
        ]).toEqual(['kpi']);
    });

    it('план ноль или не задан — источник не нужен', () => {
        expect([
            ...userPlanFactSources(INDICATORS, {
                calls_done: 0,
                calls_over_30s: null,
            }),
        ]).toEqual([]);
    });

    it('цели сотрудника ещё не загружены — ничего', () => {
        expect([...userPlanFactSources(INDICATORS, undefined)]).toEqual([]);
    });
});
