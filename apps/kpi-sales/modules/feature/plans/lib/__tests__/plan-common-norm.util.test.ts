import { describe, expect, it } from 'vitest';
import {
    canSetCommonPlanNorm,
    type PlanCommonNormRole,
} from '../plan-common-norm.util';

/*
 * Норма «для всех» — только при периметре на всех сотрудников продаж
 * портала, как у сервера (plan-perimeter.util, allSales): иначе 403.
 */

const role = (patch: Partial<PlanCommonNormRole>): PlanCommonNormRole => ({
    isSuperUser: false,
    headOf: 'op',
    visibility: 'department',
    headOfDepartmentIds: [10],
    salesDepartmentIds: [10, 20],
    ...patch,
});

describe('canSetCommonPlanNorm', () => {
    it('суперпользователь April — да, при любой роли', () => {
        expect(
            canSetCommonPlanNorm(
                role({ isSuperUser: true, headOf: null, visibility: 'own' }),
            ),
        ).toBe(true);
    });

    it('ЦУП — да', () => {
        expect(
            canSetCommonPlanNorm(
                role({ headOf: 'cup', headOfDepartmentIds: [] }),
            ),
        ).toBe(true);
    });

    it('видимость «вся структура» — да', () => {
        expect(canSetCommonPlanNorm(role({ visibility: 'all' }))).toBe(true);
    });

    it('руководитель всех отделов продаж (один ОП на портале) — да', () => {
        expect(
            canSetCommonPlanNorm(
                role({ headOfDepartmentIds: [10], salesDepartmentIds: [10] }),
            ),
        ).toBe(true);
        expect(
            canSetCommonPlanNorm(
                role({
                    headOfDepartmentIds: [20, 10, 30],
                    salesDepartmentIds: [10, 20],
                }),
            ),
        ).toBe(true);
    });

    it('руководитель части отделов — нет', () => {
        expect(canSetCommonPlanNorm(role({}))).toBe(false);
    });

    it('структура не загружена — «все отделы» не проверить: нет', () => {
        expect(
            canSetCommonPlanNorm(
                role({ headOfDepartmentIds: [], salesDepartmentIds: [] }),
            ),
        ).toBe(false);
    });
});
