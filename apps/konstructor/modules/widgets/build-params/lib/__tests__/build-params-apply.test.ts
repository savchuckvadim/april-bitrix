import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import {
    catalogFromOldInit,
    resolveRefsForBuildParams,
    type BuildParams,
    type Catalog,
} from '@/modules/entities/catalog';
import { compositionRegionCodes, defaultCompositionFor, type Composition } from '@/modules/entities/composition';
import {
    buildGarantRow,
    createSet,
    garantRows,
    leadGarantRow,
    upsertRow,
    type KRow,
    type RowSet,
} from '@/modules/entities/row-set';
import { buildParamsChangeNotice, planBuildParamsApply } from '../build-params-apply.util';

/**
 * «Далее» шага «Параметры» (решение владельца 25.12.2026): вид доступа и
 * договор общие для основного набора. Смена Интернет ↔ Проксима переводит
 * поставки всех его товаров с тем же числом ОД, договор подбирается общий, всё
 * или ничего; количество — по правилу смены договора.
 */
const catalog = catalogFromOldInit(oldInit);
const context = { regionCode: 'stv', withTax: false };

const garant = (
    key: string,
    over: Partial<{ complectCode: string; supplyCode: string; contractCode: string; quantity: number; composition: Composition }> = {},
    from: Catalog = catalog,
): KRow =>
    buildGarantRow({
        catalog: from,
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

const refsOf = (rows: KRow[]) => rows.map(row => [row.key, row.refs.supplyCode, row.refs.contractCode, row.price.quantity]);

const okOf = <T extends { ok: boolean }>(change: T): Extract<T, { ok: true }> => {
    if (!change.ok) throw new Error(`правка не собралась: ${JSON.stringify(change)}`);
    return change as Extract<T, { ok: true }>;
};

/** Тем же путём, что «Далее» (use-build-params): рефы главной строки, затем план */
const apply = (set: RowSet, params: BuildParams, regionCode = 'stv', from: Catalog = catalog) => {
    const mainRow = set.rows.find(row => row.role === 'main') ?? null;
    const refs = resolveRefsForBuildParams(from, params, mainRow?.refs ?? null)!;
    return planBuildParamsApply({ catalog: from, context, general: set, mainRow, regionCode, supplyKind: params.supplyKind, refs });
};

const PROF_PROXIMA: BuildParams = { complectType: 'prof', supplyKind: 'proxima' };
const PROF_INTERNET: BuildParams = { complectType: 'prof', supplyKind: 'internet' };

/** Каталог, где абонементы и лицензии стоят впереди помесячных договоров */
const abonFirst: Catalog = {
    ...catalog,
    contracts: {
        ...catalog.contracts,
        items: [
            ...catalog.contracts.items.filter(item => item.durationMonths > 1),
            ...catalog.contracts.items.filter(item => item.durationMonths === 1),
        ],
    },
};

describe('«Параметры»: вид доступа меняется у всех товаров основного набора', () => {
    it('Интернет → Проксима: поставки с тем же числом ОД (не Флэш), договор услуг у всех, количество прежнее', () => {
        const set = setOf(
            garant('general_main', { quantity: 4 }),
            garant('b', { complectCode: 'ur', supplyCode: 'internet_2', quantity: 4 }),
            garant('c', { complectCode: 'classic', supplyCode: 'internet_3', quantity: 4 }),
        );
        const plan = okOf(apply(set, PROF_PROXIMA));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'proxima_1', 'proxima', 4],
            ['b', 'proxima_2', 'proxima', 4],
            ['c', 'proxima_3', 'proxima', 4],
        ]);
        expect(plan.change.access).toEqual({ kind: 'proxima', odChanged: [] });
        expect(plan.change.contract).toEqual({ code: 'proxima', setWide: true, quantityReset: false });
        expect(plan.change.rows.every(row => row.setId === 'general')).toBe(true);
        expect(buildParamsChangeNotice(catalog, set, plan.change)).toBe(
            'Вид доступа «Проксима» теперь у всех товаров основного набора. ' +
                'Тип договора изменён на «Договор услуг»: прежний не подходит к выбранной линейке и виду доступа. Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('Проксима → Интернет с лицензией: поставки переведены, договор и количество прежние', () => {
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'licYear', quantity: 3 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_5', contractCode: 'licYear', quantity: 3 }),
        );
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'licYear', 3],
            ['b', 'internet_5', 'licYear', 3],
        ]);
        expect(plan.change.contract).toBeNull();
        expect(buildParamsChangeNotice(catalog, set, plan.change)).toBe('Вид доступа «Интернет» теперь у всех товаров основного набора');
    });

    it('Флэш и X-ОД: Флэш → Интернет 1 ОД, X-ОД остаётся X-ОД с тем же числом', () => {
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'proxima', quantity: 2 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_flash', contractCode: 'proxima', quantity: 2 }),
            garant('c', { complectCode: 'office', supplyCode: 'x_proxima_7', contractCode: 'proxima', quantity: 2 }),
        );
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'internet', 2],
            ['b', 'internet_1', 'internet', 2],
            ['c', 'x_internet_7', 'internet', 2],
        ]);
    });

    it('поставки с тем же числом ОД нет: ближайшая, уведомление называет товар', () => {
        const noProxima5: Catalog = {
            ...catalog,
            supplies: { ...catalog.supplies, items: catalog.supplies.items.filter(item => item.code !== 'proxima_5') },
        };
        const set = setOf(garant('general_main'), garant('b', { complectCode: 'ur', supplyCode: 'internet_5' }));
        const plan = okOf(apply(set, PROF_PROXIMA, 'stv', noProxima5));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'proxima_1', 'proxima', 1],
            ['b', 'proxima_3', 'proxima', 1],
        ]);
        expect(buildParamsChangeNotice(noProxima5, set, plan.change)).toContain(
            'Поставки с прежним числом доступов нет у «Юрист»: взята ближайшая по числу доступов',
        );
    });

    it('старая сделка: вид доступа выравнивается у каждого товара, даже если у главного он прежний', () => {
        // Интернет с абонементом и Проксима с договором услуг; смена линейки раньше уводила набор на лицензию
        const set = setOf(
            garant('general_main', { contractCode: 'abonYear', quantity: 3 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 3 }),
        );
        const plan = okOf(apply(set, { complectType: 'universal', supplyKind: 'internet' }));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'internet', 3],
            ['b', 'internet_2', 'internet', 3],
        ]);
        expect(plan.change.access?.kind).toBe('internet');
    });

    it('сборка без главного товара: вид черновика, прежний договор набора раньше помесячного', () => {
        // абонементы впереди: цепочка новой главной строки даёт абонемент, Универсалам он не подходит
        const set = setOf(
            garant('b', { complectCode: 'classic', supplyCode: 'internet_2', contractCode: 'licYear' }, abonFirst),
            garant('c', { complectCode: 'classic', supplyCode: 'proxima_3', contractCode: 'licYear' }, abonFirst),
        );
        const plan = okOf(apply(set, PROF_INTERNET, 'stv', abonFirst));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'licYear', 1],
            ['c', 'internet_3', 'licYear', 1],
        ]);
        expect(plan.change.commonContract).toBe(true);
    });

    it('договор главной строки не подошёл другому товару, помесячного общего нет: первый общий, многомесячный ставит количество 1', () => {
        // без Internet цепочка главной строки даёт абонемент, Универсалу он не подходит
        const withoutInternet: Catalog = {
            ...catalog,
            contracts: { ...catalog.contracts, items: catalog.contracts.items.filter(item => item.code !== 'internet') },
        };
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'proxima', quantity: 4 }, withoutInternet),
            garant('b', { complectCode: 'classic', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 4 }, withoutInternet),
        );
        const plan = okOf(apply(set, PROF_INTERNET, 'stv', withoutInternet));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'licHalf', 1],
            ['b', 'internet_2', 'licHalf', 1],
        ]);
        expect(plan.change.contract).toEqual({ code: 'licHalf', setWide: true, quantityReset: true });
        expect(buildParamsChangeNotice(withoutInternet, set, plan.change)).toContain(
            'Тип договора изменён на «Лицензионный полгода»: этот договор подходит всем товарам набора',
        );
    });

    it('у товара нет поставки нового вида: «Далее» не проходит, сообщение называет товар и что сделать', () => {
        // в каталоге из Проксимы только Локальная: Универсалу она доступна, ПРОФ — нет
        const onlyLocal: Catalog = {
            ...catalog,
            supplies: {
                ...catalog.supplies,
                items: catalog.supplies.items.filter(item => item.type === 'internet' || item.code === 'proxima_local'),
            },
        };
        const set = setOf(
            garant('general_main', { complectCode: 'classic' }, onlyLocal),
            garant('b', { supplyCode: 'internet_2' }, onlyLocal),
        );
        expect(apply(set, { complectType: 'universal', supplyKind: 'proxima' }, 'stv', onlyLocal)).toEqual({
            ok: false,
            message:
                'Вид доступа общий для набора: у «Бухгалтер» нет поставки вида «Проксима». Уберите этот товар из набора или оставьте прежний вид доступа',
        });
    });

    it('вид доступа прежний: поставки других товаров не трогаются', () => {
        const set = setOf(garant('general_main'), garant('b', { complectCode: 'ur', supplyCode: 'internet_5' }));
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([['general_main', 'internet_1', 'internet', 1]]);
        expect(plan.change.access).toBeNull();
        expect(buildParamsChangeNotice(catalog, set, plan.change)).toBeNull();
    });
});

describe('«Параметры»: старые сделки', () => {
    it('разные договоры: переведённый товар на договоре главного, количество общее — как у главного', () => {
        const set = setOf(
            garant('general_main', { contractCode: 'licYear', quantity: 3 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 3 }),
        );
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'licYear', 3],
            ['b', 'internet_2', 'licYear', 3],
        ]);
        expect(plan.change.contract).toEqual({ code: 'licYear', setWide: true, quantityReset: false });
        expect(plan.change.commonContract).toBe(true);
        expect(plan.change.quantityAligned).toBeNull();
        expect(buildParamsChangeNotice(catalog, set, plan.change)).toBe(
            'Вид доступа «Интернет» теперь у всех товаров основного набора. ' +
                'Тип договора изменён на «Лицензионный год»: этот договор подходит всем товарам набора. ' +
                'Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('у переведённого товара своё количество: становится как у главного, уведомление называет', () => {
        const set = setOf(
            garant('general_main', { contractCode: 'licYear', quantity: 3 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 5 }),
        );
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'licYear', 3],
            ['b', 'internet_2', 'licYear', 3],
        ]);
        expect(plan.change.quantityAligned?.quantity).toBe(3);
        expect(plan.change.quantityAligned?.rows.map(row => row.key)).toEqual(['b']);
        expect(buildParamsChangeNotice(catalog, set, plan.change)).toBe(
            'Вид доступа «Интернет» теперь у всех товаров основного набора. ' +
                'Тип договора изменён на «Лицензионный год»: этот договор подходит всем товарам набора. ' +
                'Договор общий для набора: у всех товаров набора теперь этот договор. ' +
                'Количество общее для набора: у «Юрист» количество как у главного товара: 3',
        );
    });

    it('вид доступа прежний, товар другого вида перевести некуда: совет сменить его поставку', () => {
        // из Проксимы в каталоге только Локальная: главному Универсалу она доступна, ПРОФ — нет
        const onlyLocal: Catalog = {
            ...catalog,
            supplies: {
                ...catalog.supplies,
                items: catalog.supplies.items.filter(item => item.type === 'internet' || item.code === 'proxima_local'),
            },
        };
        const set = setOf(
            garant('general_main', { complectCode: 'classic', supplyCode: 'proxima_local', contractCode: 'proxima' }, onlyLocal),
            garant('b', { supplyCode: 'internet_2' }, onlyLocal),
        );
        expect(apply(set, { complectType: 'universal', supplyKind: 'proxima' }, 'stv', onlyLocal)).toEqual({
            ok: false,
            message:
                'Вид доступа общий для набора: у «Бухгалтер» нет поставки вида «Проксима». Уберите этот товар из набора или смените его поставку',
        });
    });

    it('сборка без главного товара: новый главный с количеством набора встаёт первым', () => {
        const set = setOf(
            garant('b', { complectCode: 'ur', quantity: 4 }),
            garant('c', { complectCode: 'office', supplyCode: 'internet_2', quantity: 4 }),
        );
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([['general_main', 'internet_1', 'internet', 4]]);
        const after = plan.change.rows.reduce(upsertRow, set);
        expect(garantRows(after).map(row => row.key)).toEqual(['general_main', 'b', 'c']);
        expect(leadGarantRow(after)?.key).toBe('general_main');
    });
});

describe('«Параметры»: договор главной строки — договор основного набора', () => {
    const general = () => {
        const buh = catalog.complects.byCode['buh']!;
        return setOf(
            garant('general_main', { contractCode: 'abonYear', quantity: 3, composition: defaultCompositionFor(buh, catalog, 'stv') }),
            garant('b', { supplyCode: 'internet_2', contractCode: 'abonYear', quantity: 3, composition: defaultCompositionFor(buh, catalog, 'stv') }),
        );
    };

    it('линейка сменилась, договор подставлен: весь набор на нём, количество помесячного прежнее', () => {
        const plan = okOf(apply(general(), { complectType: 'universal', supplyKind: 'internet' }));
        expect(plan.mainKey).toBe('general_main');
        expect(refsOf(plan.change.rows)).toEqual([
            ['general_main', 'internet_1', 'internet', 3],
            ['b', 'internet_2', 'internet', 3],
        ]);
        expect(catalog.complects.byCode[plan.change.rows[0]!.refs.complectCode!]!.type).toBe('universal');
        expect(plan.change.access).toBeNull();
        expect(buildParamsChangeNotice(catalog, general(), plan.change)).toBe(
            'Тип договора изменён на «Internet»: прежний не подходит к выбранной линейке и виду доступа. Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('с регионом: составы всех строк уже на новом регионе клиента', () => {
        const buh = catalog.complects.byCode['buh']!;
        // регион клиента в составе товара (законодательство региона отмечено)
        const withRegion: Composition = { ...defaultCompositionFor(buh, catalog, 'stv'), regions: ['stv'] };
        const set = setOf(
            garant('general_main', { contractCode: 'abonYear', composition: withRegion }),
            garant('b', { supplyCode: 'internet_2', contractCode: 'abonYear', composition: withRegion }),
        );
        const plan = okOf(apply(set, { complectType: 'universal', supplyKind: 'internet' }, 'rstv'));
        expect(plan.change.rows.map(row => row.key)).toEqual(['general_main', 'b']);
        for (const row of plan.change.rows) {
            expect(compositionRegionCodes(row.composition!)).not.toContain('stv');
        }
        // у второго товара состав прежний, регион клиента в нём заменён
        expect(compositionRegionCodes(plan.change.rows[1]!.composition!)).toEqual(['rstv']);
    });

    it('договор прежний: пересобирается только главная строка', () => {
        const plan = okOf(apply(general(), PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([['general_main', 'internet_1', 'abonYear', 3]]);
        expect(plan.change.contract).toBeNull();
    });

    it('старая сделка с разными договорами: «Далее» без смены договора и вида доступа их не выравнивает', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 4 }));
        const plan = okOf(apply(set, PROF_INTERNET));
        expect(refsOf(plan.change.rows)).toEqual([['general_main', 'internet_1', 'internet', 4]]);
    });
});
