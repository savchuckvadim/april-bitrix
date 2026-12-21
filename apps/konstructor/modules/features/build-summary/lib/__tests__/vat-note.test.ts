import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { buildGarantRow, buildTotalRow, createSet, upsertRow, type KRow } from '@/modules/entities/row-set';
import { formatSetSummary } from '@/modules/widgets/price-table/lib/format-set-summary.util';
import { buildSummaryTotal } from '../build-summary.util';

/** «В том числе НДС 5%» считается только по строкам с налогом: без лицензионных договоров и бесплатных. */
const catalog = catalogFromOldInit(oldInit);
const ABON = catalog.contracts.items.find(item => item.kind === 'abon')!;
const LIC = catalog.contracts.items.find(item => item.kind === 'lic')!;

const row = (key: string, contractCode: string): KRow =>
    buildGarantRow({
        catalog,
        regionCode: 'msk',
        withTax: true,
        key,
        setId: 'general',
        role: 'main',
        complectCode: 'classic',
        supplyCode: 'internet_1',
        contractCode,
    })!;

const digits = (text: string | null | undefined) => (text ?? '').replace(/\s| /g, '');
const vat = (sum: number) => String(Math.round((sum - sum / 1.05) * 100) / 100).replace('.', ',');

describe('НДС 5% в сводке', () => {
    const abon = row('a', ABON.code);
    const lic = row('l', LIC.code);

    it('лицензия не входит в базу НДС', () => {
        const set = [abon, lic].reduce(upsertRow, createSet('general', 'general'));
        const expected = vat(abon.price.sum);
        const note = digits(buildSummaryTotal(set, true, catalog)?.note);
        expect(note).toContain(expected);
        expect(digits(formatSetSummary(set, true, catalog))).toContain(expected);
    });

    it('все строки с налогом: НДС от итога набора', () => {
        const set = [abon].reduce(upsertRow, createSet('general', 'general'));
        const total = buildTotalRow(set)!.price.sum;
        expect(digits(buildSummaryTotal(set, true, catalog)?.note)).toContain(vat(total));
    });

    it('набор только из лицензии: строки про НДС нет', () => {
        const set = upsertRow(createSet('general', 'general'), lic);
        expect(buildSummaryTotal(set, true, catalog)?.note).toBeNull();
        expect(formatSetSummary(set, true, catalog)).not.toContain('НДС');
    });

    it('бесплатная строка не мешает считать НДС от итога', () => {
        const free: KRow = { ...row('f', ABON.code), isFree: true };
        const set = [abon, free].reduce(upsertRow, createSet('general', 'general'));
        const total = buildTotalRow(set)!.price.sum;
        expect(digits(buildSummaryTotal(set, true, catalog)?.note)).toContain(vat(total));
    });
});
