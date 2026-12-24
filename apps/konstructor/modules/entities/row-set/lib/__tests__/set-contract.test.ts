import { describe, expect, it } from 'vitest';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { buildGarantRow } from '../row';
import { changeSetContract, contractsForSet, createSet, setContractCode, upsertRow } from '../set';

const catalog = catalogFromOldInit(oldInit);
const context = { regionCode: 'stv', withTax: false };

const garant = (key: string, over: Partial<{ complectCode: string; contractCode: string }> = {}): KRow =>
    buildGarantRow({
        catalog,
        regionCode: 'stv',
        withTax: false,
        key,
        setId: 'general',
        role: key === 'a' ? 'main' : 'additional',
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'internet',
        ...over,
    })!;

const setOf = (...rows: KRow[]): RowSet => rows.reduce(upsertRow, createSet('general', 'general'));

const other = contractsForSet(catalog, setOf(garant('a'))).find(contract => contract.code !== 'internet')!.code;

describe('договор набора', () => {
    it('один у всех товаров: код договора; разные: null', () => {
        expect(setContractCode(setOf(garant('a'), garant('b', { complectCode: 'ur' })))).toBe('internet');
        expect(setContractCode(setOf(garant('a'), garant('b', { contractCode: other })))).toBeNull();
        expect(setContractCode(createSet('general', 'general'))).toBeNull();
    });

    it('в выборе есть текущий договор, у пустого набора выбора нет', () => {
        const codes = contractsForSet(catalog, setOf(garant('a'), garant('b', { complectCode: 'ur' }))).map(item => item.code);
        expect(codes).toContain('internet');
        expect(contractsForSet(catalog, createSet('general', 'general'))).toEqual([]);
    });

    it('смена договора пересобирает все товары Гаранта, ключи и роли прежние', () => {
        const change = changeSetContract(catalog, context, setOf(garant('a'), garant('b', { complectCode: 'ur' })), other);
        expect(change.ok).toBe(true);
        const rows = change.ok ? change.rows : [];
        expect(rows.map(row => [row.key, row.role, row.refs.contractCode])).toEqual([
            ['a', 'main', other],
            ['b', 'additional', other],
        ]);
    });

    it('товары, у которых этот договор уже стоит, в список правок не попадают', () => {
        const change = changeSetContract(catalog, context, setOf(garant('a'), garant('b', { contractCode: other })), other);
        expect(change.ok && change.rows.map(row => row.key)).toEqual(['a']);
    });

    it('хотя бы у одного товара договор не собирается: не меняется ни один', () => {
        const broken: KRow = { ...garant('b'), refs: { ...garant('b').refs, complectCode: 'нет-такого' } };
        const change = changeSetContract(catalog, context, setOf(garant('a'), broken), other);
        expect(change).toMatchObject({ ok: false, failedRow: { key: 'b' } });
    });
});
