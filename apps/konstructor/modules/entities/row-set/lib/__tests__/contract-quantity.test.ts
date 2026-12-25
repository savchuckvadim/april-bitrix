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
    termMonthsOf,
    type Catalog,
} from '../../../catalog';
import { defaultComposition, type Composition } from '../../../composition';
import { setupAcademyTermListener, setupRowSetSyncListener } from '../../model/listeners';
import { rowSetActions, rowSetReducer } from '../../model/RowSetSlice';
import type { KRow, RowSet } from '../../model/types';
import { buildGarantRow, buildMainRowWithRefs, rebuildRowWithRefs } from '../row';
import { quantityAfterContractChange } from '../row/contract-quantity.util';
import { changeSetContract, createSet, syncSetWithComposition, upsertRow } from '../set';

/**
 * Количество при смене договора (правило владельца от 25.12.2026): переход на
 * многомесячный договор ставит количество 1, переход на помесячный его
 * сохраняет. Сервисные строки набора идут за ведущим товаром. Восстановление
 * сборки количество не трогает.
 */
const catalog = catalogFromOldInit(oldInit);
const buh = catalog.complects.byCode['buh']!;
const context = { regionCode: 'stv', withTax: false };

const MULTI_MONTH = ['abonHalf', 'abonYear', 'abonTwoYears', 'licHalf', 'licYear', 'licTwoYears'];
const MONTHLY = ['internet', 'proxima'];

interface GarantOver {
    setId?: string;
    role?: KRow['role'];
    complectCode?: string;
    supplyCode?: string;
    contractCode?: string;
    quantity?: number;
    composition?: Composition;
}

const garant = (key: string, over: GarantOver = {}): KRow =>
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

/** Каталог без помесячного договора услуг: цепочка сброса подставляет многомесячный. */
const catalogWithoutInternetContract: Catalog = {
    ...catalog,
    contracts: {
        ...catalog.contracts,
        items: catalog.contracts.items.filter(contract => contract.code !== 'internet'),
    },
};

describe('правило количества при смене договора', () => {
    it('каталог: многомесячные и помесячные договоры на месте', () => {
        for (const code of MULTI_MONTH) expect(catalog.contracts.byCode[code]!.durationMonths).toBeGreaterThan(1);
        for (const code of MONTHLY) expect(catalog.contracts.byCode[code]!.durationMonths).toBe(1);
    });

    it.each(MULTI_MONTH)('переход на многомесячный договор %s: количество 1', code => {
        expect(quantityAfterContractChange(4, 'internet', catalog.contracts.byCode[code])).toBe(1);
    });

    it.each(MONTHLY)('переход на помесячный договор %s: количество прежнее', code => {
        expect(quantityAfterContractChange(4, 'abonYear', catalog.contracts.byCode[code])).toBe(4);
    });

    it('договор прежний: количество прежнее, даже у многомесячного', () => {
        expect(quantityAfterContractChange(4, 'licYear', catalog.contracts.byCode['licYear'])).toBe(4);
        expect(quantityAfterContractChange(4, 'internet', catalog.contracts.byCode['internet'])).toBe(4);
    });

    it('общего договора не было (null): многомесячный ставит 1, помесячный сохраняет', () => {
        expect(quantityAfterContractChange(4, null, catalog.contracts.byCode['licYear'])).toBe(1);
        expect(quantityAfterContractChange(4, null, catalog.contracts.byCode['internet'])).toBe(4);
    });

    it('договора нет в каталоге: количество прежнее', () => {
        expect(quantityAfterContractChange(4, 'internet', undefined)).toBe(4);
    });
});

describe('смена договора строки', () => {
    it('«Бухгалтер», интернет, 4 месяца → лицензия на год: одна лицензия', () => {
        const row = garant('general_main', { quantity: 4 });
        const rebuilt = rebuildRowWithRefs(catalog, context, row, { contractCode: 'licYear' })!;
        expect(rebuilt.refs.contractCode).toBe('licYear');
        expect(rebuilt.price.quantity).toBe(1);
        expect(rebuilt.price.sum).toBe(rebuilt.price.current);
    });

    it.each(MULTI_MONTH)('интернет, 4 месяца → %s: количество 1', contractCode => {
        const rebuilt = rebuildRowWithRefs(catalog, context, garant('general_main', { quantity: 4 }), { contractCode })!;
        expect(rebuilt.price.quantity).toBe(1);
    });

    it('с одного многомесячного договора на другой: количество 1', () => {
        const row = garant('general_main', { contractCode: 'abonYear', quantity: 3 });
        expect(rebuildRowWithRefs(catalog, context, row, { contractCode: 'licTwoYears' })!.price.quantity).toBe(1);
    });

    it('с многомесячного договора на помесячный: количество прежнее', () => {
        const row = garant('general_main', { contractCode: 'licYear', quantity: 2 });
        const rebuilt = rebuildRowWithRefs(catalog, context, row, { contractCode: 'internet' })!;
        expect(rebuilt.price.quantity).toBe(2);
        expect(rebuilt.price.sum).toBe(rebuilt.price.current * 2);
    });

    it('поставка и комплект меняются, договор прежний: количество прежнее', () => {
        const yearly = garant('general_main', { contractCode: 'licYear', quantity: 3 });
        expect(rebuildRowWithRefs(catalog, context, yearly, { supplyCode: 'internet_5' })!.price.quantity).toBe(3);
        const complectChanged = rebuildRowWithRefs(catalog, context, yearly, { complectCode: 'ur' })!;
        expect(complectChanged.refs.contractCode).toBe('licYear');
        expect(complectChanged.price.quantity).toBe(3);
    });

    it('тот же договор выбран повторно: количество прежнее', () => {
        const yearly = garant('general_main', { contractCode: 'licYear', quantity: 3 });
        expect(rebuildRowWithRefs(catalog, context, yearly, { contractCode: 'licYear' })!.price.quantity).toBe(3);
    });

    it('смена поставки подставила помесячный договор: количество прежнее', () => {
        const row = garant('general_main', { quantity: 4 });
        const rebuilt = rebuildRowWithRefs(catalog, context, row, { supplyCode: 'proxima_1' })!;
        expect(rebuilt.refs.contractCode).toBe('proxima');
        expect(rebuilt.price.quantity).toBe(4);
    });

    it('цепочка сброса подставила многомесячный договор: количество 1', () => {
        const row = garant('general_main', { supplyCode: 'proxima_1', contractCode: 'proxima', quantity: 4 });
        const rebuilt = rebuildRowWithRefs(catalogWithoutInternetContract, context, row, { supplyCode: 'internet_1' })!;
        expect(catalog.contracts.byCode[rebuilt.refs.contractCode]!.durationMonths).toBeGreaterThan(1);
        expect(rebuilt.price.quantity).toBe(1);
    });

    it('шаг «Параметры» с собранной главной строкой идёт через то же правило', () => {
        const main = garant('general_main', { quantity: 4 });
        const refs = { complectCode: 'buh', supplyCode: 'internet_1' };
        expect(buildMainRowWithRefs(catalog, context, main, { ...refs, contractCode: 'abonYear' })!.price.quantity).toBe(1);
        expect(buildMainRowWithRefs(catalog, context, main, { ...refs, contractCode: 'internet' })!.price.quantity).toBe(4);
    });
});

describe('договор набора', () => {
    const quantities = (rows: KRow[]) => rows.map(row => [row.key, row.refs.contractCode, row.price.quantity]);

    it('все товары набора переходят на годовой договор с количеством 1', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', quantity: 4 }));
        const change = changeSetContract(catalog, context, set, 'licYear');
        expect(change.ok && quantities(change.rows)).toEqual([
            ['general_main', 'licYear', 1],
            ['b', 'licYear', 1],
        ]);
    });

    it('помесячный договор набору: количества товаров прежние', () => {
        const set = setOf(
            garant('general_main', { contractCode: 'licYear', quantity: 2 }),
            garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 2 }),
        );
        const change = changeSetContract(catalog, context, set, 'internet');
        expect(change.ok && quantities(change.rows)).toEqual([
            ['general_main', 'internet', 2],
            ['b', 'internet', 2],
        ]);
    });

    it('товар уже стоял на этом договоре: получает количество набора, цена его не пересобирается', () => {
        const kept = garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 4 });
        const set = setOf(garant('general_main', { quantity: 4 }), kept);
        const change = changeSetContract(catalog, context, set, 'licYear');
        expect(change.ok && quantities(change.rows)).toEqual([
            ['general_main', 'licYear', 1],
            ['b', 'licYear', 1],
        ]);
        const aligned = change.ok ? change.rows[1]! : kept;
        expect(aligned.price.current).toBe(kept.price.current);
        expect(aligned.price.sum).toBe(kept.price.current);
    });

    it('разные договоры сводятся к помесячному: количество товара на этом договоре не трогается', () => {
        const set = setOf(garant('general_main', { quantity: 4 }), garant('b', { complectCode: 'ur', contractCode: 'licYear', quantity: 2 }));
        const change = changeSetContract(catalog, context, set, 'internet');
        expect(change.ok && quantities(change.rows)).toEqual([['b', 'internet', 2]]);
    });

    it('договор набора уже такой: правок нет, количество прежнее', () => {
        const set = setOf(garant('general_main', { contractCode: 'licYear', quantity: 3 }));
        expect(changeSetContract(catalog, context, set, 'licYear')).toEqual({ ok: true, rows: [] });
    });
});

const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({ catalog: catalogReducer, rowSet: rowSetReducer }),
        middleware: getDefault => getDefault().concat(listenerMiddleware.middleware),
    });
    setupRowSetSyncListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupAcademyTermListener(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(catalogActions.setCatalog(catalog));
    store.dispatch(rowSetActions.setContext({ regionCode: 'stv' }));
    return store;
};

type Store = ReturnType<typeof makeStore>;

const withServices = (patch: Partial<Composition> = {}): Composition => ({
    ...defaultComposition(buh),
    consalting: 'sovex',
    ltInPacket: ['ltdisk', 'ltconnect'],
    star: true,
    ...patch,
});

/** Главный товар с сервисами и количеством набора, как после правки количества на «Ценах». */
const fill = (store: Store, quantity: number, composition: Composition) => {
    store.dispatch(rowSetActions.upsertRow(garant('general_main', { composition })));
    store.dispatch(
        rowSetActions.editRowCommercial({ setId: 'general', key: 'general_main', edit: { kind: 'quantity', value: quantity } }),
    );
};

/** Договор набора тем же путём, что селект «Тип договора» на «Ценах» (use-set-block). */
const changeContract = (store: Store, setId: string, contractCode: string) => {
    const { rowSet } = store.getState();
    const set = rowSet.general.id === setId ? rowSet.general : rowSet.alternative.find(item => item.id === setId)!;
    const change = changeSetContract(catalog, rowSet.context, set, contractCode);
    if (!change.ok) throw new Error('договор не собрался');
    change.rows.forEach(row => store.dispatch(rowSetActions.upsertRow(row)));
};

const byType = (set: RowSet) =>
    Object.fromEntries(set.rows.map(row => [row.productType, [row.refs.contractCode, row.price.quantity]]));

describe('сервисные строки после смены договора', () => {
    it('до смены: LT, консалтинг и СТАР живут с количеством набора', () => {
        const store = makeStore();
        fill(store, 4, withServices());
        expect(byType(store.getState().rowSet.general)).toEqual({
            garant: ['internet', 4],
            lt: ['internet', 4],
            consalting: ['internet', 4],
            star: ['internet', 4],
        });
    });

    it('набор перешёл на лицензию на год: у товара и сервисных строк количество 1 и новый договор', () => {
        const store = makeStore();
        fill(store, 4, withServices());
        changeContract(store, 'general', 'licYear');
        const { general } = store.getState().rowSet;
        expect(byType(general)).toEqual({
            garant: ['licYear', 1],
            lt: ['licYear', 1],
            consalting: ['licYear', 1],
            star: ['licYear', 1],
        });
        for (const row of general.rows) expect(row.price.sum).toBe(row.price.current);
    });

    it('набор перешёл на помесячный договор: количество у всех строк прежнее', () => {
        const store = makeStore();
        store.dispatch(rowSetActions.upsertRow(garant('general_main', { contractCode: 'abonYear', composition: withServices() })));
        store.dispatch(
            rowSetActions.editRowCommercial({ setId: 'general', key: 'general_main', edit: { kind: 'quantity', value: 2 } }),
        );
        changeContract(store, 'general', 'internet');
        expect(byType(store.getState().rowSet.general)).toEqual({
            garant: ['internet', 2],
            lt: ['internet', 2],
            consalting: ['internet', 2],
            star: ['internet', 2],
        });
    });

    it('два товара в наборе: оба и сервисные строки получают количество 1', () => {
        const store = makeStore();
        store.dispatch(rowSetActions.upsertRow(garant('general_main', { composition: withServices() })));
        store.dispatch(rowSetActions.upsertRow(garant('general_add', { complectCode: 'ur', composition: defaultComposition(catalog.complects.byCode['ur']!) })));
        store.dispatch(
            rowSetActions.editRowCommercial({ setId: 'general', key: 'general_main', edit: { kind: 'quantity', value: 4 } }),
        );
        changeContract(store, 'general', 'abonYear');
        const rows = store.getState().rowSet.general.rows;
        expect(rows.length).toBeGreaterThan(2);
        expect(rows.map(row => [row.refs.contractCode, row.price.quantity])).toEqual(rows.map(() => ['abonYear', 1]));
    });

    it('набор для сравнения: то же правило', () => {
        const store = makeStore();
        store.dispatch(rowSetActions.upsertRow(garant('general_main')));
        store.dispatch(rowSetActions.addComparisonSet('alt1'));
        store.dispatch(
            rowSetActions.upsertRow(garant('alt1_garant', { setId: 'alt1', role: 'comparison', composition: withServices() })),
        );
        store.dispatch(
            rowSetActions.editRowCommercial({ setId: 'alt1', key: 'alt1_garant', edit: { kind: 'quantity', value: 6 } }),
        );
        changeContract(store, 'alt1', 'licHalf');
        const { general, alternative } = store.getState().rowSet;
        expect(byType(alternative[0]!)).toEqual({
            garant: ['licHalf', 1],
            lt: ['licHalf', 1],
            consalting: ['licHalf', 1],
            star: ['licHalf', 1],
        });
        // основной набор не тронут
        expect(byType(general)).toEqual({ garant: ['internet', 1] });
    });

    it('смена договора одной строки (карточка товара): сервисные строки идут за ведущим товаром', () => {
        const store = makeStore();
        fill(store, 4, withServices());
        const { rowSet } = store.getState();
        const main = rowSet.general.rows.find(row => row.key === 'general_main')!;
        store.dispatch(rowSetActions.upsertRow(rebuildRowWithRefs(catalog, rowSet.context, main, { contractCode: 'abonHalf' })!));
        expect(byType(store.getState().rowSet.general)).toEqual({
            garant: ['abonHalf', 1],
            lt: ['abonHalf', 1],
            consalting: ['abonHalf', 1],
            star: ['abonHalf', 1],
        });
    });

    it('академия на срок: 12 месяцев интернета и год абонемента дают один срок, строка остаётся', () => {
        const store = makeStore();
        fill(store, 12, withServices({ academy: 'academy_15' }));
        const before = store.getState().rowSet.general.rows.find(row => row.productType === 'academy')!;
        expect(before.price.quantity).toBe(12);

        changeContract(store, 'general', 'abonYear');
        const after = store.getState().rowSet.general.rows.find(row => row.productType === 'academy')!;
        expect(after.refs.contractCode).toBe('abonYear');
        expect(after.price.quantity).toBe(1);
        // пакет прежний: срок сделки остался 12 месяцев (цену меняет только скидка договора)
        expect(after.refs.serviceCode).toBe(before.refs.serviceCode);
        expect(termMonthsOf(after.price.quantity, catalog.contracts.byCode['abonYear']!)).toBe(
            termMonthsOf(before.price.quantity, catalog.contracts.byCode['internet']!),
        );
    });

    describe('академия «до конца комплекта» со своим количеством', () => {
        const academyOf = (set: RowSet) => set.rows.find(item => item.productType === 'academy')!;

        /** Своё количество больше 1 приносит только старый слепок: в новой сборке оно всегда 1. */
        const legacySet = (contractCode: string, ownQuantity: number) => {
            const row = garant('general_main', { contractCode, composition: withServices({ academy: 'academy_18' }) });
            const synced = syncSetWithComposition(setOf(row), catalog, context);
            const rows = synced.rows.map(item =>
                item.productType === 'academy' ? { ...item, price: { ...item.price, quantity: ownQuantity } } : item,
            );
            return { row, set: { ...synced, rows } };
        };

        it('договор прежний: пересборка набора своё количество сохраняет', () => {
            const { set } = legacySet('internet', 4);
            expect(academyOf(set).quantityLocked).toBe(true);
            expect(academyOf(syncSetWithComposition(set, catalog, context)).price.quantity).toBe(4);
        });

        it('ведущий товар перешёл на лицензию на год: своё количество 1', () => {
            const { row, set } = legacySet('internet', 4);
            const yearly = rebuildRowWithRefs(catalog, context, row, { contractCode: 'licYear' })!;
            const changed = academyOf(syncSetWithComposition(upsertRow(set, yearly), catalog, context));
            expect(changed.refs.contractCode).toBe('licYear');
            expect(changed.price.quantity).toBe(1);
        });

        it('ведущий товар перешёл на помесячный договор: своё количество прежнее', () => {
            const { row, set } = legacySet('licYear', 3);
            const monthly = rebuildRowWithRefs(catalog, context, row, { contractCode: 'internet' })!;
            const changed = academyOf(syncSetWithComposition(upsertRow(set, monthly), catalog, context));
            expect(changed.refs.contractCode).toBe('internet');
            expect(changed.price.quantity).toBe(3);
        });
    });
});

describe('восстановление сборки количество не трогает', () => {
    /** Сборка, как её записали до правила: годовая лицензия с количеством 4 у товара и сервисных строк. */
    const savedGeneral = (): RowSet =>
        syncSetWithComposition(
            setOf(garant('general_main', { contractCode: 'licYear', quantity: 4, composition: withServices() })),
            catalog,
            context,
        );

    it('restore кладёт набор как записан', () => {
        const saved = savedGeneral();
        expect(byType(saved)).toEqual({
            garant: ['licYear', 4],
            lt: ['licYear', 4],
            consalting: ['licYear', 4],
            star: ['licYear', 4],
        });
        const store = makeStore();
        store.dispatch(rowSetActions.restore({ general: saved, alternative: [] }));
        expect(store.getState().rowSet.general).toEqual(saved);
    });

    it('пересборка восстановленного набора (наполнение, пересчёт цен) количество сохраняет', () => {
        const store = makeStore();
        store.dispatch(rowSetActions.restore({ general: savedGeneral(), alternative: [] }));
        store.dispatch(rowSetActions.resyncSet({ setId: 'general' }));
        store.dispatch(
            rowSetActions.setRowComposition({ setId: 'general', key: 'general_main', composition: withServices({ star: false }) }),
        );
        expect(byType(store.getState().rowSet.general)).toEqual({
            garant: ['licYear', 4],
            lt: ['licYear', 4],
            consalting: ['licYear', 4],
        });
    });
});
