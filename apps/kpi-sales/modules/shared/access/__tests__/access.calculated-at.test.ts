import { describe, expect, it } from 'vitest';
import { checkAccess } from '../access.rules';
import {
    type AccessContext,
    type AppFeatureFlags,
    EAccessFeature,
} from '../access.types';

/*
 * Подпись «рассчитано 15.12 в 21:49» в шапке отчёта — только реальному
 * суперпользователю, и в «Смотреть как…» тоже (решение владельца 15.12).
 * «Пересчитать» — по прежнему праву REPORT_RECALCULATE.
 */

const FEATURES: AppFeatureFlags = {
    financeTab: true,
    plans: true,
    aiAnalytics: true,
    aiAnalyticsPortalEnabled: true,
    aiAnalyticsSelfViewEnabled: false,
};

const ctx = (overrides: Partial<AccessContext> = {}): AccessContext => ({
    features: FEATURES,
    headOf: null,
    isSuperUser: false,
    isRealSuperUser: false,
    isViewAs: false,
    isMulti: false,
    isSelf: false,
    ...overrides,
});

const canSeeNote = (overrides: Partial<AccessContext>): boolean =>
    checkAccess(EAccessFeature.REPORT_CALCULATED_AT, ctx(overrides));

describe('ACCESS_RULES — REPORT_CALCULATED_AT (подпись «рассчитано …»)', () => {
    it('суперпользователь видит подпись', () => {
        expect(canSeeNote({ isSuperUser: true, isRealSuperUser: true })).toBe(true);
    });

    it('суперпользователь в «Смотреть как…» менеджера — видит', () => {
        expect(
            canSeeNote({ isViewAs: true, isRealSuperUser: true, isSelf: true }),
        ).toBe(true);
    });

    it('руководитель любого уровня не видит', () => {
        expect(canSeeNote({ headOf: 'group' })).toBe(false);
        expect(canSeeNote({ headOf: 'op' })).toBe(false);
        expect(canSeeNote({ headOf: 'cup' })).toBe(false);
    });

    it('менеджер не видит', () => {
        expect(canSeeNote({ isSelf: true })).toBe(false);
    });

    it('«Пересчитать» руководителю остаётся', () => {
        expect(
            checkAccess(EAccessFeature.REPORT_RECALCULATE, ctx({ headOf: 'op' })),
        ).toBe(true);
    });
});
