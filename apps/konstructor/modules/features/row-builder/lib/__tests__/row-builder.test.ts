import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit, filterContractsForSupply } from '@/modules/entities/catalog';
import { defaultCompositionFor } from '@/modules/entities/composition';
import { buildGarantRow, createSet, upsertRow, type KRow, type RowSet } from '@/modules/entities/row-set';
import {
    BUILDER_NO_COMMON_CONTRACT,
    builderContractChoice,
    builderContractLabel,
    initialBuilderRefs,
    planRowAdd,
    type RowAddInput,
} from '../row-builder.util';

/**
 * Мастер добавления Гаранта (решение владельца 25.12.2026: договор и
 * количество в наборе общие): в чипах только договоры, подходящие набору;
 * старая сделка с разными договорами не выравнивается молча; новый товар
 * получает количество набора.
 */
const catalog = catalogFromOldInit(oldInit);
const context = { regionCode: 'stv', withTax: false };

const garant = (
    key: string,
    over: Partial<{ complectCode: string; supplyCode: string; contractCode: string; quantity: number }> = {},
): KRow =>
    buildGarantRow({
        catalog,
        regionCode: 'stv',
        withTax: false,
        key,
        setId: 'general',
        role: key === 'general_main' ? 'main' : 'additional',
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'internet',
        ...over,
    })!;

const setOf = (...rows: KRow[]): RowSet => rows.reduce(upsertRow, createSet('general', 'general'));

const codes = (items: { code: string }[]) => items.map(item => item.code);

const rowContracts = (complectType: 'prof' | 'universal', supplyCode: string) =>
    filterContractsForSupply(catalog, complectType, supplyCode);

const input = (over: Partial<RowAddInput> = {}): RowAddInput => ({
    key: 'general_add',
    role: 'additional',
    complectCode: 'ur',
    supplyCode: 'internet_1',
    contractCode: 'internet',
    composition: defaultCompositionFor(catalog.complects.byCode['ur']!, catalog, 'stv'),
    ...over,
});

const refsOf = (rows: KRow[]) => rows.map(row => [row.key, row.refs.supplyCode, row.refs.contractCode, row.price.quantity]);

describe('мастер: договор нового товара', () => {
    it('договор набора подходит товару: берётся он, чипов нет', () => {
        const choice = builderContractChoice(catalog, setOf(garant('general_main')), rowContracts('prof', 'internet_2'), 'licYear');
        expect(choice).toMatchObject({ contractCode: 'internet', isFixed: true, changesSetContract: false });
        expect(builderContractLabel(choice)).toBe('Тип договора');
    });

    it('не подходит (Универсалу абонемент): в чипах только общие с набором, выбор сохраняется, пометка про набор', () => {
        const set = setOf(garant('general_main', { contractCode: 'abonYear' }));
        const choice = builderContractChoice(catalog, set, rowContracts('universal', 'internet_1'), 'licYear');
        expect(codes(choice.contracts)).toEqual(['internet', 'licHalf', 'licYear', 'licTwoYears']);
        expect(choice).toMatchObject({ contractCode: 'licYear', isFixed: false, changesSetContract: true, isUnavailable: false });
        expect(builderContractLabel(choice)).toBe('Тип договора — станет договором набора');
    });

    it('выбор вне общих (прежний абонемент): по умолчанию первый общий', () => {
        const set = setOf(garant('general_main', { contractCode: 'abonYear' }));
        expect(builderContractChoice(catalog, set, rowContracts('universal', 'internet_1'), 'abonYear').contractCode).toBe('internet');
    });

    it('у поставки нет договора, общего с набором (каталог портала без Internet и лицензий): добавить нельзя, подсказка', () => {
        const onlyAbon = {
            ...catalog,
            contracts: { ...catalog.contracts, items: catalog.contracts.items.filter(item => item.code.startsWith('abon')) },
        };
        const set = setOf(garant('general_main', { contractCode: 'abonYear' }));
        const choice = builderContractChoice(onlyAbon, set, filterContractsForSupply(onlyAbon, 'universal', 'internet_1'), 'abonYear');
        expect(choice).toMatchObject({ contracts: [], isUnavailable: true, changesSetContract: false });
        expect(BUILDER_NO_COMMON_CONTRACT).toBe('Для этой поставки нет договора, общего с товарами набора: выберите другую поставку');
    });

    it('старая сделка с разными договорами и новый набор для сравнения: все договоры товара, набор не меняется', () => {
        const divergent = setOf(garant('general_main'), garant('b', { contractCode: 'licYear' }));
        const all = rowContracts('prof', 'internet_1');
        expect(builderContractChoice(catalog, divergent, all, 'abonYear')).toEqual({
            contracts: all,
            contractCode: 'abonYear',
            isFixed: false,
            changesSetContract: false,
            isUnavailable: false,
        });
        expect(builderContractChoice(catalog, null, all, 'abonYear').contracts).toBe(all);
    });
});

describe('мастер: количество и договор нового товара в наборе', () => {
    it('новый товар получает количество набора', () => {
        const change = planRowAdd(catalog, context, setOf(garant('general_main', { quantity: 4 })), input());
        expect(change?.ok && refsOf(change.rows)).toEqual([['general_add', 'internet_1', 'internet', 4]]);
        expect(change?.ok && change.contract).toBeNull();
    });

    it('выбор сменил договор набора на многомесячный: у всех количество 1', () => {
        const set = setOf(garant('general_main', { contractCode: 'abonYear', quantity: 3 }));
        const change = planRowAdd(catalog, context, set, input({ complectCode: 'classic', contractCode: 'licYear' }));
        expect(change?.ok && refsOf(change.rows)).toEqual([
            ['general_add', 'internet_1', 'licYear', 1],
            ['general_main', 'internet_1', 'licYear', 1],
        ]);
        expect(change?.ok && change.contract).toEqual({ code: 'licYear', setWide: true, quantityReset: true });
    });

    it('выбор сменил договор набора на помесячный: количество набора у всех прежнее', () => {
        const set = setOf(garant('general_main', { contractCode: 'abonYear', quantity: 3 }));
        const change = planRowAdd(catalog, context, set, input({ complectCode: 'classic', contractCode: 'internet' }));
        expect(change?.ok && refsOf(change.rows)).toEqual([
            ['general_add', 'internet_1', 'internet', 3],
            ['general_main', 'internet_1', 'internet', 3],
        ]);
    });

    it('старая сделка с разными договорами: товар встаёт со своим договором и количеством набора, остальные не трогаются', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 4 }));
        const change = planRowAdd(catalog, context, set, input({ key: 'general_add', complectCode: 'office', contractCode: 'abonYear' }));
        expect(change?.ok && refsOf(change.rows)).toEqual([['general_add', 'internet_1', 'abonYear', 4]]);
        expect(change?.ok && change.contract).toBeNull();
    });

    it('новый набор для сравнения: количество 1, договор свой', () => {
        const set = createSet('alt1', 'alternative');
        const change = planRowAdd(catalog, context, set, input({ key: 'alt1_garant', role: 'comparison', contractCode: 'licYear' }));
        expect(change?.ok && refsOf(change.rows)).toEqual([['alt1_garant', 'internet_1', 'licYear', 1]]);
        expect(change?.ok && change.rows[0]!.setId).toBe('alt1');
    });
});

describe('мастер: стартовый выбор из допустимых поставок', () => {
    it('есть главный: его комплект, поставка и договор', () => {
        const main = garant('general_main', { supplyCode: 'internet_2', contractCode: 'abonYear' });
        expect(initialBuilderRefs(catalog, setOf(main), main)).toEqual({
            complectCode: 'buh',
            supplyCode: 'internet_2',
            contractCode: 'abonYear',
        });
    });

    it('набор на Проксиме, образца нет: Проксима 1 ОД (не Интернет 1 ОД и не Флэш), договор под неё', () => {
        const set = setOf(garant('b', { complectCode: 'ur', supplyCode: 'proxima_5', contractCode: 'proxima' }));
        expect(initialBuilderRefs(catalog, set, null)).toEqual({
            complectCode: 'buh',
            supplyCode: 'proxima_1',
            contractCode: 'proxima',
        });
    });

    it('пустая сборка: Бухгалтер, Интернет 1 ОД, Internet', () => {
        expect(initialBuilderRefs(catalog, createSet('general', 'general'), null)).toEqual({
            complectCode: 'buh',
            supplyCode: 'internet_1',
            contractCode: 'internet',
        });
    });

    it('новый набор для сравнения: образец на Проксиме, поставки любые — поставка образца', () => {
        const main = garant('general_main', { supplyCode: 'proxima_3', contractCode: 'licYear' });
        expect(initialBuilderRefs(catalog, null, main).supplyCode).toBe('proxima_3');
    });
});
