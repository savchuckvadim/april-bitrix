import { describe, expect, it } from 'vitest';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '../../../catalog';
import type { KRow } from '../../model/types';
import { buildAcademyRow } from '../row';
import { applySetTaxChange, createSet, upsertRow } from '../set';

const catalog = catalogFromOldInit(oldInit);
const pkg = catalog.academy.find(item => item.code === 'academy_15')!;
const abon = catalog.contracts.byCode['abonYear']!;

const academy = (withTax: boolean): KRow =>
    buildAcademyRow({
        catalog,
        withTax,
        regionCode: 'msk',
        key: 'a',
        setId: 'general',
        role: 'main',
        academyCode: pkg.code,
        supplyCode: 'internet_1',
        contractCode: abon.code,
    })!;

describe('академия «на срок» и смена поставщика', () => {
    it('сборка с налогом и пересчёт с «без налога» на «с налогом» дают одну цену', () => {
        const set = upsertRow(createSet('general', 'general'), academy(false));
        const next = applySetTaxChange(set, catalog, false, true);
        expect(next.rows[0]!.price.base).toBe(academy(true).price.base);
        expect(academy(true).price.base).toBeGreaterThan(academy(false).price.base);
    });

    it('туда-обратно: налог снимается и ставится ровно один раз', () => {
        const set = upsertRow(createSet('general', 'general'), academy(true));
        const off = applySetTaxChange(set, catalog, true, false);
        expect(off.rows[0]!.price.base).toBe(academy(false).price.base);
        const on = applySetTaxChange(off, catalog, false, true);
        expect(on.rows[0]!.price.base).toBe(academy(true).price.base);
    });
});
