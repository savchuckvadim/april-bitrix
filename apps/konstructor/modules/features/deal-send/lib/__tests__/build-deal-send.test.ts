import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { ALL_REGIONS_LEGISLATION, defaultComposition } from '@/modules/entities/composition';
import { buildGarantRow, createSet, upsertRow } from '@/modules/entities/row-set';
import { buildDealSendRequest, buildInfoblockFields, buildProductFields } from '../build-deal-send.util';

/**
 * Маппер deal-send: поля сделки — названия блоков по группам (легаси
 * field-reducer), продуктовые — главная строка, тексты поставки — бэк по
 * supplyCode, товарные строки — general.
 */
const catalog = catalogFromOldInit(oldInit);
const complect = catalog.complects.byCode['buh']!;
const composition = {
    ...defaultComposition(complect),
    infoblocks: ['rus', 'reg', 'la', 'bbu', 'ntss'],
    ers: ['erprov'],
    erPackets: ['perbuh'],
    ersInPacket: ['erxs', 'ertax'],
    lt: ['ltsut', 'ltconstructor'],
    ltInPacket: ['ltdisk', 'ltconnect'],
    freeBlocks: ['praim', 'online2'],
    consalting: 'sovex',
    star: true,
};
const mainRow = {
    ...buildGarantRow({
        catalog,
        regionCode: 'stv',
        withTax: false,
        key: 'r1',
        setId: 'general',
        role: 'main' as const,
        complectCode: 'buh',
        supplyCode: 'internet_5',
        contractCode: 'abonYear',
    })!,
    composition,
};
const general = upsertRow(createSet('general', 'general'), mainRow);
const field = (fields: Array<{ code: string; appType?: string; value: unknown }>, code: string, appType?: string) =>
    fields.find(f => f.code === code && (!appType || f.appType === appType))?.value;

describe('buildInfoblockFields', () => {
    const fields = buildInfoblockFields(catalog, composition);

    it('инфоблоки раскладываются по группам названиями; isLa-бесплатные — в судебную практику', () => {
        expect(field(fields, 'npa')).toEqual(['Законодательство России', 'Региональное законодательство']);
        expect(field(fields, 'la')).toEqual([
            catalog.infoblocks['la']!.name,
            catalog.infoblocks['online2']!.name,
        ]);
        expect(field(fields, 'c')).toEqual([catalog.infoblocks['bbu']!.name]);
        expect(field(fields, 'sp')).toEqual([catalog.infoblocks['ntss']!.name]);
        expect(field(fields, 'free_blocks')).toEqual([catalog.infoblocks['praim']!.name]);
    });

    it('ЭР, пакеты, LT (бесплатные / в пакете / сам пакет по весу), консалтинг, СТАР', () => {
        expect(field(fields, 'er')).toEqual([catalog.infoblocks['erprov']!.name]);
        expect(field(fields, 'per')).toEqual([catalog.infoblocks['perbuh']!.name]);
        expect(field(fields, 'erinpac')).toHaveLength(2);
        expect(field(fields, 'lt')).toHaveLength(2);
        expect(field(fields, 'ltinpac')).toHaveLength(2);
        // ltdisk + ltconnect = вес 2 → Малый пакет
        expect(field(fields, 'plt')).toEqual([
            catalog.services.ltPackages.find(pkg => pkg.weight === 2)!.fullName,
        ]);
        expect(field(fields, 'consalting')).toEqual(
            ['hotline', 'sovex'].map(code => catalog.services.consalting.find(s => s.code === code)!.name),
        );
        expect(field(fields, 'star')).toHaveLength(1);
        // пустые списки не шлём
        expect(fields.every(f => Array.isArray(f.value) && f.value.length > 0)).toBe(true);
    });
});

describe('поле НПА: региональное законодательство', () => {
    const legislation = (code: string) => catalog.regions.byCode[code]!.infoblock;
    const withRegions = { ...composition, regions: ['stv', 'spb'], regionsUnweighted: ['kali'] };
    const npaOf = (value: typeof withRegions, options: { clientRegionCode: string | null; npaMultiple: boolean }) =>
        field(buildInfoblockFields(catalog, value, false, options), 'npa');

    it('обычное поле: законодательство только региона клиента', () => {
        expect(npaOf(withRegions, { clientRegionCode: 'stv', npaMultiple: false })).toEqual([
            'Законодательство России',
            legislation('stv'),
        ]);
    });

    it('множественное поле: законодательства всех регионов состава, и считающих вес, и нет', () => {
        expect(npaOf(withRegions, { clientRegionCode: 'stv', npaMultiple: true })).toEqual([
            'Законодательство России',
            legislation('stv'),
            legislation('spb'),
            legislation('kali'),
        ]);
    });

    it('в обычное поле идёт регион клиента, даже если в составе другие регионы', () => {
        const replaced = { ...composition, regions: ['spb'], regionsUnweighted: [] };
        expect(npaOf(replaced, { clientRegionCode: 'stv', npaMultiple: false })).toEqual([
            'Законодательство России',
            legislation('stv'),
        ]);
    });

    it('множественное поле без регионов в составе: законодательство региона клиента', () => {
        const none = { ...composition, regions: [], regionsUnweighted: [] };
        expect(npaOf(none, { clientRegionCode: 'stv', npaMultiple: true })).toEqual([
            'Законодательство России',
            legislation('stv'),
        ]);
    });

    it('все регионы каталога: одна строка и в обычном поле, и в множественном', () => {
        const all = {
            ...composition,
            regions: catalog.regions.items.map(region => region.code),
            regionsUnweighted: [],
        };
        const expected = ['Законодательство России', ALL_REGIONS_LEGISLATION];
        expect(npaOf(all, { clientRegionCode: 'stv', npaMultiple: true })).toEqual(expected);
        expect(npaOf(all, { clientRegionCode: 'stv', npaMultiple: false })).toEqual(expected);
    });

    it('региона нигде нет: остаётся название блока', () => {
        expect(npaOf(withRegions, { clientRegionCode: null, npaMultiple: false })).toEqual([
            'Законодательство России',
            'Региональное законодательство',
        ]);
    });

    it('запрос целиком берёт регион клиента и множественность поля из входа', () => {
        const request = buildDealSendRequest({
            domain: 'gsr.bitrix24.ru',
            dealId: 1,
            userId: 2,
            companyId: 3,
            dealName: 'Сделка',
            catalog,
            general: upsertRow(createSet('general', 'general'), { ...mainRow, composition: withRegions }),
            mainRow: { ...mainRow, composition: withRegions },
            clientRegionCode: 'stv',
            npaMultiple: true,
            target: { kind: 'smart', smartType: 'service_offer' },
        });
        expect(field(request.fields, 'npa')).toEqual([
            'Законодательство России',
            legislation('stv'),
            legislation('spb'),
            legislation('kali'),
        ]);
    });
});

describe('buildProductFields / buildDealSendRequest', () => {
    it('продуктовые поля главной строки: комплект, тип договора, срок, поставка', () => {
        const fields = buildProductFields(catalog, mainRow);
        expect(field(fields, 'complect_name')).toBe(complect.fullTitle);
        expect(field(fields, 'contract_type', 'document')).toBe(catalog.contracts.byCode['abonYear']!.bitrixItemId);
        expect(field(fields, 'abonement_time')).toBe(12);
        expect(field(fields, 'supply')).toBe('Интернет 5 ОД');
        expect(field(fields, 'quantity_for_kp')).toBe(catalog.supplies.byCode['internet_5']!.quantityForKp);
        expect(field(fields, 'consalting', 'product')).toBeDefined();
    });

    it('запрос целиком: адрес поставки для текстов бэка, строки general, пустые поля отфильтрованы', () => {
        const request = buildDealSendRequest({
            domain: 'gsr.bitrix24.ru',
            dealId: null,
            userId: 447,
            companyId: 95817,
            dealName: 'Тест',
            catalog,
            general,
            mainRow,
        });
        expect(request.supplyCode).toBe('internet_5');
        expect(request.contractKind).toBe('abon');
        expect(request.opened).toBe(true);
        expect(request.productRows).toHaveLength(1);
        expect(request.productRows![0]!.productId).toBe(catalog.contracts.byCode['abonYear']!.bitrixItemId);
        expect(request.fields.some(f => f.code === 'supply_for_contract')).toBe(false);
        expect(request.fields.every(f => f.value !== '' && f.value !== null)).toBe(true);
    });

    // 17.12.2026: состав комплекта в сделку не пишется — договор собирается
    // из базы, а длинные списки переполняли строку сделки в Битриксе.
    it('сделка: состава комплекта в запросе нет, продуктовые поля остаются', () => {
        const request = buildDealSendRequest({
            domain: 'gsr.bitrix24.ru',
            dealId: 1,
            userId: 447,
            companyId: 95817,
            dealName: 'Тест',
            catalog,
            general,
            mainRow,
        });
        for (const code of ['npa', 'la', 'c', 'sp', 'er', 'per', 'erinpac', 'lt', 'plt', 'ltinpac', 'free_blocks', 'star']) {
            expect(field(request.fields, code)).toBeUndefined();
        }
        expect(field(request.fields, 'consalting', 'update')).toBeUndefined();
        expect(field(request.fields, 'complect_name')).toBe(complect.fullTitle);
        expect(field(request.fields, 'consalting', 'product')).toBeDefined();
    });

    it('элемент смарта сервисного отдела: состав комплекта уходит как раньше', () => {
        const request = buildDealSendRequest({
            domain: 'gsr.bitrix24.ru',
            dealId: 1,
            userId: 447,
            companyId: 95817,
            dealName: 'Тест',
            catalog,
            general,
            mainRow,
            target: { kind: 'smart', smartType: 'service_offer' },
        });
        expect(request.fields).toEqual(
            expect.arrayContaining(buildInfoblockFields(catalog, composition)),
        );
    });

    it('переданные товарные строки уходят в запрос как есть, поля сделки остаются от общего набора', () => {
        const productRows = [
            { productName: 'Первая', price: 10, quantity: 1, sort: 0 },
            { productName: 'Вторая', price: 20, quantity: 1, sort: 1 },
        ];
        const base = {
            domain: 'gsr.bitrix24.ru',
            dealId: null,
            userId: 447,
            companyId: 95817,
            dealName: 'Тест',
            catalog,
            general,
            mainRow,
        };

        const request = buildDealSendRequest({ ...base, productRows });

        expect(request.productRows).toEqual(productRows);
        expect(request.fields).toEqual(buildDealSendRequest(base).fields);
    });
});

describe('поля сделки: доп. пакеты LT', () => {
    const small = () => catalog.services.ltPackages.find(pkg => pkg.weight === 2)!.fullName;
    const big = () => catalog.services.ltPackages.find(pkg => pkg.weight === 5)!.fullName;
    const nameOf = (code: string) => catalog.services.lt.find(service => service.code === code)!.name;

    it('plt — по значению на пакет; ltinpac — все сервисы без повторов', () => {
        const fields = buildInfoblockFields(catalog, {
            ...composition,
            ltOther: [
                {
                    id: 'a',
                    services: ['ltdisk', 'ltbusiness', 'ltdocmail', 'ltexsog', 'ltpatent'],
                    alternativeName: 'Своё имя',
                },
                { id: 'b', services: ['ltsut'], alternativeName: null },
            ],
        });
        expect(field(fields, 'plt')).toEqual([small(), big()]);
        expect(field(fields, 'ltinpac')).toEqual(
            ['ltdisk', 'ltconnect', 'ltbusiness', 'ltdocmail', 'ltexsog', 'ltpatent'].map(nameOf),
        );
        // бесплатные — отдельным полем, как раньше
        expect(field(fields, 'lt')).toEqual(['ltsut', 'ltconstructor'].map(nameOf));
    });

    it('пакет веса 4 продажам в plt не идёт, сервисному идёт', () => {
        const four = {
            ...composition,
            ltInPacket: ['ltdisk', 'ltconnect', 'ltbusiness', 'ltdocmail'],
        };
        expect(field(buildInfoblockFields(catalog, four), 'plt')).toBeUndefined();
        expect(field(buildInfoblockFields(catalog, four, true), 'plt')).toHaveLength(1);
    });
});
