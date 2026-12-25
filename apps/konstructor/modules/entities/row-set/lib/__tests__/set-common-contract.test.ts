import { describe, expect, it } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import {
    catalogActions,
    catalogFromOldInit,
    catalogReducer,
    resolveSupply,
    type Catalog,
} from '../../../catalog';
import { defaultCompositionFor, type Composition } from '../../../composition';
import { setupRowSetSyncListener } from '../../model/listeners';
import { rowSetActions, rowSetReducer } from '../../model/RowSetSlice';
import type { KRow, RowSet } from '../../model/types';
import { buildGarantRow, explainRefsRebuildFailure, rebuildRowWithRefs, type RowRefsPatch } from '../row';
import {
    applyRowToSet,
    changeRowRefsInSet,
    changeSetContract,
    contractBlockers,
    contractChangeCauseOf,
    createSet,
    garantRows,
    setChangeNotice,
    setContractCode,
    setContractFailureMessage,
    suppliesInSet,
    upsertRow,
    type SetRowsChange,
} from '../set';

/**
 * Договор и вид доступа в наборе общие (решения владельца 25.12.2026): договор,
 * который потянула правка товара, — договор всего набора, всё или ничего;
 * вид доступа задаёт ведущий товар (главный у «Основного», первый Гарант у
 * набора для сравнения). Количество — по правилу quantityAfterContractChange.
 * Восстановление сборки договоры не выравнивает.
 */
const catalog = catalogFromOldInit(oldInit);
const context = { regionCode: 'stv', withTax: false };

interface GarantOver {
    setId?: string;
    role?: KRow['role'];
    complectCode?: string;
    supplyCode?: string;
    contractCode?: string;
    quantity?: number;
    composition?: Composition;
}

const garant = (key: string, over: GarantOver = {}, from: Catalog = catalog): KRow =>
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

/** Набор для сравнения: первый товар ведущий */
const altOf = (...rows: KRow[]): RowSet => rows.reduce(upsertRow, createSet('alt1', 'alternative'));

const alt = (key: string, over: GarantOver = {}, from: Catalog = catalog): KRow =>
    garant(key, { setId: 'alt1', role: 'comparison', ...over }, from);

const refsOf = (rows: KRow[]) => rows.map(row => [row.key, row.refs.supplyCode, row.refs.contractCode, row.price.quantity]);

const kindsOf = (supplies: { type: string }[]) => [...new Set(supplies.map(supply => supply.type))];

const okOf = (change: SetRowsChange): Extract<SetRowsChange, { ok: true }> => {
    if (!change.ok) throw new Error(`правка не собралась: ${change.message}`);
    return change;
};

const messageOf = (change: SetRowsChange): string => (change.ok ? '' : change.message);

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

describe('совместимость договора с поставкой', () => {
    it('договор, чужой для поставки товара, не собирается', () => {
        expect(rebuildRowWithRefs(catalog, context, garant('general_main'), { contractCode: 'proxima' })).toBeNull();
    });

    it('сообщение называет договор и поставку', () => {
        expect(explainRefsRebuildFailure(catalog, context, garant('general_main'), { contractCode: 'proxima' })).toBe(
            'Бухгалтер: договор «Договор услуг» не подходит к поставке «Интернет 1 ОД»',
        );
    });

    it('договора нет в каталоге портала: так и сказано', () => {
        expect(explainRefsRebuildFailure(catalog, context, garant('general_main'), { contractCode: 'key' })).toBe(
            'Бухгалтер: договора «key» нет в каталоге портала',
        );
    });

    it('договор набора отказывает, если у товара поставка не та', () => {
        const set = setOf(garant('general_main'), garant('b', { supplyCode: 'proxima_1', contractCode: 'proxima' }));
        expect(changeSetContract(catalog, context, set, 'proxima')).toMatchObject({ ok: false, failedRow: { key: 'general_main' } });
    });
});

describe('поставки товара в наборе: вид доступа задаёт ведущий товар', () => {
    const general = setOf(garant('general_main'), garant('b', { complectCode: 'ur', supplyCode: 'internet_2' }));
    const comparison = altOf(alt('alt1_garant'), alt('alt1_second', { complectCode: 'ur' }));

    it('«Основной»: главному и дополнительным — вид главного', () => {
        expect(kindsOf(suppliesInSet(catalog, general, 'prof', 'general_main'))).toEqual(['internet']);
        expect(kindsOf(suppliesInSet(catalog, general, 'prof', 'b'))).toEqual(['internet']);
    });

    it('мастер в «Основном»: новый товар — вид главного', () => {
        expect(kindsOf(suppliesInSet(catalog, general, 'universal', null))).toEqual(['internet']);
    });

    it('набор для сравнения: первому товару — любой вид, остальным — вид первого', () => {
        expect(kindsOf(suppliesInSet(catalog, comparison, 'prof', 'alt1_garant'))).toEqual(['internet', 'proxima']);
        expect(kindsOf(suppliesInSet(catalog, comparison, 'prof', 'alt1_second'))).toEqual(['internet']);
    });

    it('новый набор для сравнения и пустой набор: любые поставки', () => {
        expect(kindsOf(suppliesInSet(catalog, null, 'prof', null))).toEqual(['internet', 'proxima']);
        expect(kindsOf(suppliesInSet(catalog, createSet('general', 'general'), 'prof', null))).toEqual(['internet', 'proxima']);
    });
});

describe('карточка: договор, который потянула поставка или комплект, — договор набора', () => {
    it('ОД с цепочкой сброса (Флэш): договор услуг у всего набора, помесячный сохраняет количество', () => {
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'licYear', quantity: 3 }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'licYear', quantity: 3 }),
        );
        const next = { supplyCode: 'proxima_flash' };
        const change = okOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, next));
        expect(refsOf(change.rows)).toEqual([
            ['b', 'proxima_flash', 'proxima', 3],
            ['general_main', 'proxima_1', 'proxima', 3],
        ]);
        expect(setChangeNotice(catalog, set, change, contractChangeCauseOf(next))).toBe(
            'Тип договора изменён на «Договор услуг»: прежний не подходит к этой поставке. Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('комплект другой линейки потянул многомесячный договор: весь набор на нём с количеством 1', () => {
        const withoutInternet: Catalog = {
            ...catalog,
            contracts: { ...catalog.contracts, items: catalog.contracts.items.filter(item => item.code !== 'internet') },
        };
        const set = setOf(
            garant('general_main', { contractCode: 'abonYear', quantity: 3 }),
            garant('b', { contractCode: 'abonYear', quantity: 3 }),
        );
        const next = { complectCode: 'classic' };
        // у Универсала абонемента нет: первый допустимый — лицензия на полгода
        const change = okOf(changeRowRefsInSet(withoutInternet, context, set, set.rows[1]!, next));
        expect(refsOf(change.rows)).toEqual([
            ['b', 'internet_1', 'licHalf', 1],
            ['general_main', 'internet_1', 'licHalf', 1],
        ]);
        expect(setChangeNotice(withoutInternet, set, change, contractChangeCauseOf(next))).toBe(
            'Тип договора изменён на «Лицензионный полгода»: прежний не подходит к этому комплекту. Договор и количество общие для набора: у всех товаров набора теперь этот договор и количество 1',
        );
    });

    it('смена комплекта между линейками сохраняет вид доступа и число ОД', () => {
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'proxima' }),
            garant('b', { complectCode: 'classic', supplyCode: 'proxima_local', contractCode: 'proxima' }),
        );
        // у ПРОФ Локальной нет: Проксима с тем же одним доступом; Интернет 1 ОД был бы другим видом
        const change = okOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { complectCode: 'buh' }));
        expect(refsOf(change.rows)).toEqual([['b', 'proxima_1', 'proxima', 1]]);
    });

    it('договор прежний (ОД, комплект): другие товары не трогаются, сообщать нечего', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', quantity: 4 }));
        const bySupply = okOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { supplyCode: 'internet_5' }));
        expect(refsOf(bySupply.rows)).toEqual([['b', 'internet_5', 'internet', 4]]);
        expect(bySupply.contract).toBeNull();
        const byComplect = okOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { complectCode: 'office' }));
        expect(byComplect.rows.map(row => row.key)).toEqual(['b']);
        expect(setChangeNotice(catalog, set, byComplect, 'complect')).toBeNull();
    });
});

describe('набор для сравнения: первый товар меняет вид доступа всего набора', () => {
    it('Интернет → Проксима: остальные переведены с тем же числом ОД, договор общий, количество прежнее', () => {
        const set = altOf(alt('alt1_garant', { quantity: 4 }), alt('alt1_second', { complectCode: 'ur', supplyCode: 'internet_2', quantity: 4 }));
        const change = okOf(changeRowRefsInSet(catalog, context, set, set.rows[0]!, { supplyCode: 'proxima_1' }));
        expect(refsOf(change.rows)).toEqual([
            ['alt1_garant', 'proxima_1', 'proxima', 4],
            ['alt1_second', 'proxima_2', 'proxima', 4],
        ]);
        expect(change.access).toEqual({ kind: 'proxima', odChanged: [] });
        expect(setChangeNotice(catalog, set, change, 'supply')).toBe(
            'Вид доступа «Проксима» теперь у всех товаров набора. ' +
                'Тип договора изменён на «Договор услуг»: прежний не подходит к этой поставке. Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('поставки с тем же числом ОД нет: ближайшая, уведомление называет товар', () => {
        const noProxima5: Catalog = {
            ...catalog,
            supplies: { ...catalog.supplies, items: catalog.supplies.items.filter(item => item.code !== 'proxima_5') },
        };
        const set = altOf(alt('alt1_garant'), alt('alt1_second', { complectCode: 'ur', supplyCode: 'internet_5' }));
        const change = okOf(changeRowRefsInSet(noProxima5, context, set, set.rows[0]!, { supplyCode: 'proxima_1' }));
        expect(refsOf(change.rows)).toEqual([
            ['alt1_garant', 'proxima_1', 'proxima', 1],
            ['alt1_second', 'proxima_3', 'proxima', 1],
        ]);
        expect(change.access?.odChanged.map(row => row.key)).toEqual(['alt1_second']);
        expect(setChangeNotice(noProxima5, set, change, 'supply')).toContain(
            'Поставки с прежним числом доступов нет у «Юрист»: взята ближайшая по числу доступов',
        );
    });

    it('договор первого товара подошёл не всем: помесячный общий раньше первого общего', () => {
        // абонементы впереди: цепочка первого товара даёт абонемент, Универсалу он не подходит
        const set = altOf(
            alt('alt1_garant', { supplyCode: 'proxima_1', contractCode: 'proxima', quantity: 2 }, abonFirst),
            alt('alt1_second', { complectCode: 'classic', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 2 }, abonFirst),
        );
        const change = okOf(changeRowRefsInSet(abonFirst, context, set, set.rows[0]!, { supplyCode: 'internet_1' }));
        expect(refsOf(change.rows)).toEqual([
            ['alt1_garant', 'internet_1', 'internet', 2],
            ['alt1_second', 'internet_2', 'internet', 2],
        ]);
        expect(change.commonContract).toBe(true);
        expect(setChangeNotice(abonFirst, set, change, 'supply')).toBe(
            'Вид доступа «Интернет» теперь у всех товаров набора. ' +
                'Тип договора изменён на «Internet»: этот договор подходит всем товарам набора. Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('старый набор с разными договорами: сосед перешёл на договор первого товара, количество как у первого', () => {
        const set = altOf(
            alt('alt1_garant', { supplyCode: 'proxima_1', contractCode: 'licYear', quantity: 3 }),
            alt('alt1_second', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 3 }),
        );
        const change = okOf(changeRowRefsInSet(catalog, context, set, set.rows[0]!, { supplyCode: 'internet_1' }));
        expect(refsOf(change.rows)).toEqual([
            ['alt1_garant', 'internet_1', 'licYear', 3],
            ['alt1_second', 'internet_2', 'licYear', 3],
        ]);
        expect(change.contract).toEqual({ code: 'licYear', setWide: true, quantityReset: false });
        expect(setChangeNotice(catalog, set, change, 'supply')).toBe(
            'Вид доступа «Интернет» теперь у всех товаров набора. ' +
                'Тип договора изменён на «Лицензионный год»: этот договор подходит всем товарам набора. ' +
                'Договор общий для набора: у всех товаров набора теперь этот договор',
        );
    });

    it('старый набор с товарами разного вида: правка второго товара на вид первого выравнивает набор, количество как у первого', () => {
        const set = altOf(
            alt('alt1_garant'),
            alt('alt1_second', { complectCode: 'ur', supplyCode: 'proxima_1', contractCode: 'proxima', quantity: 2 }),
            alt('alt1_third', { complectCode: 'office', supplyCode: 'proxima_2', contractCode: 'proxima', quantity: 2 }),
        );
        const change = okOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { supplyCode: 'internet_1' }));
        expect(refsOf(change.rows)).toEqual([
            ['alt1_second', 'internet_1', 'internet', 1],
            ['alt1_third', 'internet_2', 'internet', 1],
        ]);
        expect(change.access?.kind).toBe('internet');
        expect(setChangeNotice(catalog, set, change, 'supply')).toContain(
            'Количество общее для набора: у «Юрист», «Офис» количество как у первого товара: 1',
        );
    });

    it('у товара нет поставки нового вида: отказ, набор прежний', () => {
        // из Проксимы в каталоге только Локальная: Универсалу она доступна, ПРОФ — нет
        const onlyLocal: Catalog = {
            ...catalog,
            supplies: {
                ...catalog.supplies,
                items: catalog.supplies.items.filter(item => item.type === 'internet' || item.code === 'proxima_local'),
            },
        };
        const set = altOf(alt('alt1_garant', { complectCode: 'classic' }, onlyLocal), alt('alt1_second', {}, onlyLocal));
        expect(changeRowRefsInSet(onlyLocal, context, set, set.rows[0]!, { supplyCode: 'proxima_local' })).toEqual({
            ok: false,
            message:
                'Вид доступа общий для набора: у «Бухгалтер» нет поставки вида «Проксима». Уберите этот товар из набора или оставьте прежний вид доступа',
        });
    });
});

describe('отказ: набор не меняется целиком', () => {
    it('у другого товара договор не собирается: сообщение как у селекта договора набора', () => {
        const c = garant('c', { supplyCode: 'proxima_2', contractCode: 'licYear' });
        const broken: KRow = { ...c, refs: { ...c.refs, complectCode: 'нет-такого' } };
        const set = setOf(
            garant('general_main', { supplyCode: 'proxima_1', contractCode: 'licYear' }),
            garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'licYear' }),
            broken,
        );
        const message = messageOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { supplyCode: 'proxima_flash' }));
        expect(message).toBe(setContractFailureMessage(catalog, context, set, { failedRow: broken, contractCode: 'proxima' }));
        expect(message).toBe(
            `Договор общий для набора: у «${broken.names.name}» договор «Договор услуг» не собирается: комплект «нет-такого» не найден в каталоге`,
        );
    });

    it('старая сделка, «Основной»: поставка увела товар на другой вид доступа, договор не подходит соседу — подсказка про «Параметры»', () => {
        // в наборе на Интернете два товара на Проксиме (до правила); двойник главного назван «дополнительный»
        const set = setOf(
            garant('general_main'),
            garant('b', { supplyCode: 'proxima_1', contractCode: 'proxima' }),
            garant('c', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'proxima' }),
        );
        expect(messageOf(changeRowRefsInSet(catalog, context, set, set.rows[1]!, { supplyCode: 'internet_2' }))).toBe(
            'Договор общий для набора: у «Бухгалтер» (дополнительный) с поставкой «Интернет 2 ОД» нет договора «Договор услуг». Вид доступа меняется у всего набора на шаге «Параметры»',
        );
    });

    it('подсказка набора для сравнения: сменить вид доступа у первого товара', () => {
        const set = altOf(
            alt('alt1_garant'),
            alt('alt1_second', { complectCode: 'ur', supplyCode: 'proxima_1', contractCode: 'proxima' }),
            alt('alt1_third', { complectCode: 'office', supplyCode: 'proxima_2', contractCode: 'proxima' }),
        );
        const changedRow = alt('alt1_second', { complectCode: 'ur' });
        expect(
            setContractFailureMessage(catalog, context, set, {
                failedRow: set.rows[2]!,
                contractCode: 'internet',
                changedRow,
                previousRow: set.rows[1]!,
            }),
        ).toBe(
            'Договор общий для набора: у «Юрист» с поставкой «Интернет 1 ОД» нет договора «Договор услуг». Вид доступа общий для набора: смените его у первого товара набора',
        );
    });

    it('сам товар не собрался: сообщение о его правке', () => {
        const set = setOf(garant('general_main'));
        const next: RowRefsPatch = { complectCode: 'нет-такого' };
        expect(changeRowRefsInSet(catalog, context, set, set.rows[0]!, next)).toEqual({
            ok: false,
            message: explainRefsRebuildFailure(catalog, context, set.rows[0]!, next),
        });
    });
});

describe('подсказка карточки: кто мешает общему договору', () => {
    it('общий договор есть: никто', () => {
        expect(contractBlockers(catalog, setOf(garant('general_main'), garant('b', { complectCode: 'ur' })))).toEqual([]);
    });

    it('старая сделка: Флэш (только договор услуг) рядом с Интернетом мешает', () => {
        const flash = garant('b', { complectCode: 'ur', supplyCode: 'proxima_flash', contractCode: 'proxima' });
        const set = setOf(garant('general_main'), garant('c', { complectCode: 'office', supplyCode: 'internet_2' }), flash);
        expect(contractBlockers(catalog, set).map(row => row.key)).toEqual(['b']);
    });
});

describe('мастер: новый товар и договор набора', () => {
    it('новый товар на договоре набора: набор не трогается', () => {
        const set = setOf(garant('general_main', { quantity: 4 }));
        const change = okOf(applyRowToSet(catalog, context, set, garant('general_add', { complectCode: 'ur' })));
        expect(change.rows.map(row => row.key)).toEqual(['general_add']);
        expect(change.contract).toBeNull();
    });

    it('договор набора товару не подошёл (Универсалу абонемент), выбран общий: это договор всего набора', () => {
        const set = setOf(garant('general_main', { contractCode: 'abonYear', quantity: 3 }));
        const added = garant('general_add', { complectCode: 'classic', quantity: 3 });
        const change = okOf(applyRowToSet(catalog, context, set, added));
        expect(refsOf(change.rows)).toEqual([
            ['general_add', 'internet_1', 'internet', 3],
            ['general_main', 'internet_1', 'internet', 3],
        ]);
        expect(change.contract).toEqual({ code: 'internet', setWide: true, quantityReset: false });
    });

    it('старая сделка с разными договорами: новый товар встаёт со своим, остальные не выравниваются', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 4 }));
        const added = garant('general_add', { complectCode: 'office', contractCode: 'abonYear' });
        expect(applyRowToSet(catalog, context, set, added)).toEqual({ ok: true, setId: 'general', rows: [added], contract: null });
    });

    it('новый набор для сравнения: договора у него ещё нет, товар встаёт как есть', () => {
        const set = createSet('alt1', 'alternative');
        const row = alt('alt1_garant', { contractCode: 'licYear' });
        expect(applyRowToSet(catalog, context, set, row)).toEqual({ ok: true, setId: 'alt1', rows: [row], contract: null });
    });
});

const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({ catalog: catalogReducer, rowSet: rowSetReducer }),
        middleware: getDefault => getDefault().concat(listenerMiddleware.middleware),
    });
    setupRowSetSyncListener(listenerMiddleware as ListenerMiddlewareInstance);
    /** Сколько разных договоров и видов доступа у товаров каждого набора видно после каждого действия */
    const seen: number[] = [];
    listenerMiddleware.startListening({
        predicate: () => true,
        effect: (_action, api) => {
            const { rowSet } = api.getState() as ReturnType<typeof store.getState>;
            for (const set of [rowSet.general, ...rowSet.alternative]) {
                const rows = garantRows(set);
                seen.push(new Set(rows.map(row => row.refs.contractCode)).size);
                seen.push(new Set(rows.map(row => resolveSupply(catalog, row.refs.supplyCode)?.type)).size);
            }
        },
    });
    store.dispatch(catalogActions.setCatalog(catalog));
    store.dispatch(rowSetActions.setContext({ regionCode: 'stv' }));
    return { store, seen };
};

type Store = ReturnType<typeof makeStore>['store'];

const setIn = (store: Store, setId: string): RowSet => {
    const { rowSet } = store.getState();
    return rowSet.general.id === setId ? rowSet.general : rowSet.alternative.find(item => item.id === setId)!;
};

/** Тем же путём, что карточка товара на «Ценах» (use-row-card: changeRefs) */
const cardChange = (store: Store, setId: string, key: string, next: Pick<RowRefsPatch, 'complectCode' | 'supplyCode'>) => {
    const set = setIn(store, setId);
    const change = changeRowRefsInSet(catalog, store.getState().rowSet.context, set, set.rows.find(row => row.key === key)!, next);
    if (change.ok) store.dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
    return change;
};

/** Тем же путём, что селект договора в строке набора (use-set-block: changeContract) */
const setSelectChange = (store: Store, setId: string, contractCode: string) => {
    const set = setIn(store, setId);
    const change = changeSetContract(catalog, store.getState().rowSet.context, set, contractCode);
    if (change.ok && change.rows.length) store.dispatch(rowSetActions.upsertSetRows({ setId, rows: change.rows }));
    return change;
};

const withServices = (complectCode: string): Composition => ({
    ...defaultCompositionFor(catalog.complects.byCode[complectCode]!, catalog, 'stv'),
    consalting: 'sovex',
    ltInPacket: ['ltdisk', 'ltconnect'],
    star: true,
});

const byType = (set: RowSet) =>
    set.rows.map(row => [row.productType, row.refs.contractCode, row.price.quantity]);

describe('стор: правка набора пишется одним действием', () => {
    it('ОД главного товара с цепочкой сброса: слушатель не видит набор с разными договорами, сервисы за ведущим', () => {
        const { store, seen } = makeStore();
        store.dispatch(
            rowSetActions.upsertRow(
                garant('general_main', { supplyCode: 'proxima_1', contractCode: 'licYear', composition: withServices('buh') }),
            ),
        );
        store.dispatch(
            rowSetActions.upsertRow(
                garant('b', { complectCode: 'ur', supplyCode: 'proxima_2', contractCode: 'licYear', composition: withServices('ur') }),
            ),
        );
        seen.length = 0;
        // use-main-supply-select: ОД главного товара → Флэш, договор только «Договор услуг»
        const change = cardChange(store, 'general', 'general_main', { supplyCode: 'proxima_flash' });
        expect(change.ok).toBe(true);
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every(size => size <= 1)).toBe(true);
        const general = setIn(store, 'general');
        expect(new Set(general.rows.map(row => row.refs.contractCode))).toEqual(new Set(['proxima']));
        expect(general.rows.map(row => row.productType)).toEqual(['garant', 'garant', 'lt', 'consalting', 'star']);
    });

    it('первый товар набора для сравнения сменил вид доступа: набор целиком на новом виде и договоре, основной не тронут', () => {
        const { store, seen } = makeStore();
        store.dispatch(rowSetActions.upsertRow(garant('general_main', { quantity: 4 })));
        store.dispatch(rowSetActions.addComparisonSet('alt1'));
        store.dispatch(
            rowSetActions.upsertSetRows({
                setId: 'alt1',
                rows: [
                    alt('alt1_garant', { quantity: 4, composition: withServices('buh') }),
                    alt('alt1_second', { complectCode: 'ur', supplyCode: 'internet_3', quantity: 4 }),
                ],
            }),
        );
        seen.length = 0;
        const change = cardChange(store, 'alt1', 'alt1_garant', { supplyCode: 'proxima_1' });
        expect(change.ok).toBe(true);
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every(size => size <= 1)).toBe(true);
        expect(refsOf(garantRows(setIn(store, 'alt1')))).toEqual([
            ['alt1_garant', 'proxima_1', 'proxima', 4],
            ['alt1_second', 'proxima_3', 'proxima', 4],
        ]);
        expect(byType(setIn(store, 'alt1')).map(([type]) => type)).toEqual(['garant', 'garant', 'lt', 'consalting', 'star']);
        expect(byType(setIn(store, 'general'))).toEqual([['garant', 'internet', 4]]);
    });

    it('селект договора набора для сравнения: договор у всех его товаров, сервисы за ведущим', () => {
        const { store } = makeStore();
        store.dispatch(rowSetActions.addComparisonSet('alt1'));
        store.dispatch(
            rowSetActions.upsertSetRows({
                setId: 'alt1',
                rows: [
                    alt('alt1_garant', { quantity: 4, composition: withServices('buh') }),
                    alt('alt1_second', { complectCode: 'ur', quantity: 4 }),
                ],
            }),
        );
        expect(setSelectChange(store, 'alt1', 'licHalf').ok).toBe(true);
        expect(byType(setIn(store, 'alt1'))).toEqual([
            ['garant', 'licHalf', 1],
            ['garant', 'licHalf', 1],
            ['lt', 'licHalf', 1],
            ['consalting', 'licHalf', 1],
            ['star', 'licHalf', 1],
        ]);
    });

    it('upsertSetRows пишет только строки своего набора', () => {
        const { store } = makeStore();
        store.dispatch(rowSetActions.upsertRow(garant('general_main', { quantity: 4 })));
        store.dispatch(rowSetActions.addComparisonSet('alt1'));
        const general = setIn(store, 'general');
        store.dispatch(rowSetActions.upsertSetRows({ setId: 'general', rows: [alt('alt1_garant', { contractCode: 'licYear' })] }));
        expect(setIn(store, 'general')).toEqual(general);
        expect(setIn(store, 'alt1').rows).toEqual([]);
    });
});

describe('восстановление сборки договоры не выравнивает', () => {
    /** Старая сделка: у товаров набора договоры разные */
    const saved = (): RowSet =>
        setOf(
            garant('general_main', { quantity: 4 }),
            garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 4 }),
        );

    it('сторож: restore пишет набор как есть, разные договоры слепка остаются', () => {
        const { store } = makeStore();
        const general = saved();
        store.dispatch(rowSetActions.restore({ general, alternative: [] }));
        expect(setIn(store, 'general')).toEqual(general);
        expect(setContractCode(setIn(store, 'general'))).toBeNull();
    });

    it('правка без смены договора другие товары не трогает', () => {
        const { store } = makeStore();
        store.dispatch(rowSetActions.restore({ general: saved(), alternative: [] }));
        const change = cardChange(store, 'general', 'general_main', { supplyCode: 'internet_2' });
        expect(change.ok && change.contract).toBeNull();
        expect(refsOf(garantRows(setIn(store, 'general')))).toEqual([
            ['general_main', 'internet_2', 'internet', 4],
            ['b', 'internet_1', 'licYear', 4],
        ]);
    });

    it('явная смена договора в строке набора выравнивает; товар, уже стоявший на нём, получает количество 1', () => {
        const { store } = makeStore();
        store.dispatch(rowSetActions.restore({ general: saved(), alternative: [] }));
        expect(setSelectChange(store, 'general', 'licYear').ok).toBe(true);
        expect(refsOf(garantRows(setIn(store, 'general')))).toEqual([
            ['general_main', 'internet_1', 'licYear', 1],
            ['b', 'internet_1', 'licYear', 1],
        ]);
    });
});
