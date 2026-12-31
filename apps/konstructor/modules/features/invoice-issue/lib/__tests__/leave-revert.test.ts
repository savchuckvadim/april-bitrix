import { describe, expect, it } from 'vitest';
import type { RowSet } from '@/modules/entities/row-set';
import { buildOwnerOf, needsRevertOnLeave, type OwnedBuild } from '../leave-revert.util';

const GENERAL: RowSet = { id: 'general', kind: 'general', rows: [], collapsed: false };
const buildOf = (owner: string | null, regionCode = 'stv'): OwnedBuild => ({
    regionCode,
    general: GENERAL,
    alternative: [],
    owner,
});

describe('уход с формы без счёта: откат правок', () => {
    it('правки есть, вариант прежний: сборка возвращается; правок нет — возвращать нечего', () => {
        expect(needsRevertOnLeave(buildOf('102'), buildOf('102', 'msk'))).toBe(true);
        expect(needsRevertOnLeave(buildOf('102'), buildOf('102'))).toBe(false);
        expect(needsRevertOnLeave(buildOf(null), buildOf(null, 'msk'))).toBe(true);
    });

    it.each([
        ['открыли другой вариант', '205'],
        ['начали новый вариант', 'new'],
    ])('пока счёт выставлялся, %s: его сборка остаётся на экране', (_title, owner) => {
        expect(needsRevertOnLeave(buildOf('102'), buildOf(owner, 'msk'))).toBe(false);
    });

    it('вариант сам закрылся по стадии: сборка на экране прежняя, правки возвращаются', () => {
        expect(needsRevertOnLeave(buildOf('102'), buildOf(null, 'msk'))).toBe(true);
    });

    it('чья сборка: начатый новый вариант, открытый или сама сделка', () => {
        expect(buildOwnerOf({ openVariantSmartId: null, isNewVariantPending: true })).toBe('new');
        expect(buildOwnerOf({ openVariantSmartId: 102, isNewVariantPending: false })).toBe('102');
        expect(buildOwnerOf({ openVariantSmartId: null, isNewVariantPending: false })).toBeNull();
    });
});
