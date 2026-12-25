import { describe, expect, it } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import {
    catalogActions,
    catalogFromOldInit,
    catalogReducer,
} from '@/modules/entities/catalog';
import {
    buildGarantRow,
    createSet,
    rowSetActions,
    rowSetReducer,
    setupRowSetSyncListener,
    upsertRow,
    type KRow,
    type RowSet,
} from '@/modules/entities/row-set';
import {
    documentProviderReducer,
    documentProvidertAC,
    type Provider,
} from '@/modules/entities/provider';
import {
    restoreSnapshotRecord,
    serializeV2,
    snapshotReducer,
    type V1Record,
} from '@/modules/entities/snapshot';
import { initPortal, portalReducer, type Portal } from '@/modules/entities/portal';
import { buildCurrentSnapshotV2 } from '@/modules/entities/snapshot';
import { buildLibrarySnapshot } from '@/modules/entities/library/model/LibraryThunk';
import type { RootState } from '../../store';
import { setupDealProviderListener } from '../start-store-listeners';
import { setupProviderTaxListener } from '../provider-tax.listener';

/**
 * Налог поставщика и слепок: цены строк запечены с налогом, поэтому порядок
 * прихода «слепок / поставщик» не должен менять сумму; пересчёт (×1.05 / ÷1.05)
 * идёт ровно один раз и только при реальной смене налога.
 */

const catalog = catalogFromOldInit(oldInit);
const ABON = catalog.contracts.items.find(item => item.kind === 'abon')!;
const LIC = catalog.contracts.items.find(item => item.kind === 'lic')!;

const WITH_TAX = { id: 'tax', name: 'С налогом', withTax: true } as unknown as Provider;
const NO_TAX = { id: 'plain', name: 'Без налога', withTax: false } as unknown as Provider;
const PROVIDERS = [NO_TAX, WITH_TAX];

const makeRow = (key: string, contractCode: string, withTax: boolean): KRow =>
    buildGarantRow({
        catalog,
        regionCode: 'msk',
        withTax,
        key,
        setId: 'general',
        role: 'main',
        complectCode: 'classic',
        supplyCode: 'internet_1',
        contractCode,
    })!;

const makeSet = (withTax: boolean): RowSet => {
    // бесплатная строка от налога не зависит: слушатель её пропускает
    const free: KRow = { ...makeRow('free', ABON.code, false), isFree: true };
    return [makeRow('abon', ABON.code, withTax), makeRow('lic', LIC.code, withTax), free].reduce(
        upsertRow,
        createSet('general', 'general'),
    );
};

/**
 * Запись слепка: withTax опускается у «старого» слепка без признака;
 * savedProvider — поставщик, которого помнит слепок (записи с 23.12.2026).
 */
const makeRecord = (savedWithTax: boolean, writeFlag: boolean, savedProvider: Provider | null = null): V1Record =>
    ({
        rows: JSON.stringify(
            serializeV2({
                state: {
                    regionCode: 'msk',
                    contractCode: ABON.code,
                    supplyCode: 'internet_1',
                    general: makeSet(savedWithTax),
                    alternative: [],
                    templateId: null,
                    rqId: null,
                    pdf: null,
                    ...(writeFlag ? { withTax: savedWithTax } : {}),
                    provider: savedProvider ? { id: savedProvider.id, name: savedProvider.name } : null,
                },
                dealId: 1,
                domain: 'd.bitrix24.ru',
                userId: 1,
                savedAt: '2026-12-21T00:00:00.000Z',
            }),
        ),
    }) as unknown as V1Record;

/** Портал со слепком поля «поставщик сделки» (document_provider). */
const PORTAL = {
    bitrixDeal: { bitrixfields: [{ code: 'document_provider', bitrixId: 'DOC_PROV' }] },
} as unknown as Portal;

const makeStore = (dealProvider: Provider | null = null) => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            catalog: catalogReducer,
            rowSet: rowSetReducer,
            snapshot: snapshotReducer,
            documentProvider: documentProviderReducer,
            portal: portalReducer,
            app: (state = {
                dealId: 1,
                domain: 'd.bitrix24.ru',
                bitrix: { user: { ID: '1' }, deal: dealProvider ? { UF_CRM_DOC_PROV: dealProvider.name } : {} },
            }) => state,
            offerPdf: (state = { origin: 'default' }) => state,
            // заготовка «Избранного» берёт Word-шаблон КП, подставленный на экране
            offerTemplateWord: (state = { selectedTemplate: null }) => state,
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(
                listenerMiddleware.middleware,
            ),
    });
    // порядок как в startStoreListeners: поставщик сделки → пересчёт набора → налог.
    // Слушатели одного действия идут в порядке регистрации, и от него зависит,
    // кто первым увидит приход портала и поставщика.
    setupDealProviderListener(listenerMiddleware);
    setupRowSetSyncListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupProviderTaxListener(listenerMiddleware);
    store.dispatch(catalogActions.setCatalog(catalog));
    return store;
};
type Store = ReturnType<typeof makeStore>;

/** Портал загружен: поставщик сделки определён. */
const portalLoaded = (store: Store) => {
    store.dispatch(initPortal.fulfilled(PORTAL, 'req', { domain: 'd.bitrix24.ru', deal: null }));
};
const portalFailed = (store: Store) => {
    store.dispatch(initPortal.rejected(null, 'req', { domain: 'd.bitrix24.ru', deal: null }, 'ошибка'));
};

/** Список поставщиков пришёл; currentId — выбор пользователя из настроек. */
const providerArrives = (store: Store, provider: Provider) => {
    store.dispatch(
        documentProvidertAC.setFetched({ providers: PROVIDERS, currentId: provider.id }),
    );
};
const restore = (store: Store, record: V1Record) =>
    store.dispatch(restoreSnapshotRecord(record) as never) as unknown as Promise<void>;
/** Слепок сделки: его поставщик — подсказка выбора при входе. */
const restoreDeal = (store: Store, record: V1Record) =>
    store.dispatch(restoreSnapshotRecord(record, { isDealSnapshot: true }) as never) as unknown as Promise<void>;

const prices = (store: Store) => {
    const rows = store.getState().rowSet.general.rows;
    const byKey = (key: string) => rows.find(row => row.key === key)!.price;
    return { abon: byKey('abon').base, lic: byKey('lic').base, free: byKey('free').base };
};

const taxed = makeSet(true);
const plain = makeSet(false);
const expected = (set: RowSet) => ({
    abon: set.rows.find(row => row.key === 'abon')!.price.base,
    lic: set.rows.find(row => row.key === 'lic')!.price.base,
    free: set.rows.find(row => row.key === 'free')!.price.base,
});

describe('налог поставщика и слепок', () => {
    it('сборка: налог только у не-LIC, у лицензионного договора цена без налога', () => {
        expect(expected(taxed).lic).toBe(expected(plain).lic);
        expect(expected(taxed).abon).toBeGreaterThan(expected(plain).abon);
    });

    it('слепок с налогом, потом поставщик с налогом: цены не меняются', async () => {
        const store = makeStore();
        portalLoaded(store);
        await restore(store, makeRecord(true, true));
        providerArrives(store, WITH_TAX);
        expect(prices(store)).toEqual(expected(taxed));
        expect(store.getState().rowSet.context.withTax).toBe(true);
    });

    it('поставщик с налогом, потом слепок с налогом: цены не меняются', async () => {
        const store = makeStore();
        portalLoaded(store);
        providerArrives(store, WITH_TAX);
        await restore(store, makeRecord(true, true));
        expect(prices(store)).toEqual(expected(taxed));
    });

    it('слепок без налога, поставщик с налогом пришёл раньше: строки пересчитаны один раз', async () => {
        const store = makeStore();
        portalLoaded(store);
        providerArrives(store, WITH_TAX);
        await restore(store, makeRecord(false, true));
        const result = prices(store);
        expect(result.abon).toBe(expected(taxed).abon);
        expect(result.lic).toBe(expected(plain).lic);
        expect(result.free).toBe(expected(plain).free);
        // повторный приход того же поставщика ничего не меняет
        providerArrives(store, WITH_TAX);
        expect(prices(store)).toEqual(result);
    });

    it('смена поставщика с налогом на поставщика без налога: ÷1.05 ровно один раз, LIC и бесплатные не тронуты', async () => {
        const store = makeStore();
        portalLoaded(store);
        await restore(store, makeRecord(true, true));
        providerArrives(store, WITH_TAX);
        store.dispatch(documentProvidertAC.setCurrent(NO_TAX.id));
        expect(prices(store)).toEqual(expected(plain));
        store.dispatch(documentProvidertAC.setCurrent(NO_TAX.id));
        expect(prices(store)).toEqual(expected(plain));
        expect(store.getState().rowSet.context.withTax).toBe(false);
    });

    it('старый слепок без признака, потом поставщик с налогом: налог принят, цены не меняются', async () => {
        const store = makeStore();
        portalLoaded(store);
        await restore(store, makeRecord(true, false));
        expect(store.getState().rowSet.context.taxUnknown).toBe(true);
        providerArrives(store, WITH_TAX);
        expect(prices(store)).toEqual(expected(taxed));
        expect(store.getState().rowSet.context.withTax).toBe(true);
        expect(store.getState().rowSet.context.taxUnknown).toBe(false);
        // следующая смена поставщика считается от принятого налога
        store.dispatch(documentProvidertAC.setCurrent(NO_TAX.id));
        expect(prices(store)).toEqual(expected(plain));
    });

    it('старый слепок без признака, поставщик пришёл раньше: цены не меняются', async () => {
        const store = makeStore();
        portalLoaded(store);
        providerArrives(store, WITH_TAX);
        await restore(store, makeRecord(true, false));
        expect(prices(store)).toEqual(expected(taxed));
        expect(store.getState().rowSet.context.taxUnknown).toBe(false);
    });

    it('старый слепок без налога и поставщик без налога: цены не меняются', async () => {
        const store = makeStore();
        portalLoaded(store);
        await restore(store, makeRecord(false, false));
        providerArrives(store, NO_TAX);
        expect(prices(store)).toEqual(expected(plain));
    });

    it('смена региона после слепка собирает цены с налогом слепка', async () => {
        const store = makeStore();
        portalLoaded(store);
        await restore(store, makeRecord(true, true));
        providerArrives(store, WITH_TAX);
        store.dispatch(rowSetActions.setContext({ regionCode: 'msk' }));
        expect(store.getState().rowSet.context.withTax).toBe(true);
        expect(prices(store).lic).toBe(expected(plain).lic);
        expect(prices(store).abon).toBe(expected(taxed).abon);
    });
});

describe('налог при холодном и тёплом старте', () => {
    // поставщик из настроек пользователя приходит раньше поставщика сделки
    const coldStart = (store: Store, userProvider: Provider) => {
        providerArrives(store, userProvider);
        portalLoaded(store);
    };
    const generalOf = (store: Store) => store.getState().rowSet.general;

    it('слепок с налогом, пользователь без налога, сделка с налогом: ни одного пересчёта', async () => {
        const store = makeStore(WITH_TAX);
        await restore(store, makeRecord(true, true));
        const restoredGeneral = generalOf(store);
        coldStart(store, NO_TAX);
        expect(prices(store)).toEqual(expected(taxed));
        // строки не переписывались: круга ÷1.05 / ×1.05 нет, ручной итог цел
        expect(generalOf(store)).toBe(restoredGeneral);
        expect(store.getState().documentProvider.current?.id).toBe(WITH_TAX.id);
    });

    it('старая запись без признака: налог принят по поставщику сделки, а не по настройкам пользователя', async () => {
        const store = makeStore(WITH_TAX);
        await restore(store, makeRecord(true, false));
        const restoredGeneral = generalOf(store);
        providerArrives(store, NO_TAX);
        // портал ещё не загружен: налог не принят, признак жив
        expect(store.getState().rowSet.context.taxUnknown).toBe(true);
        portalLoaded(store);
        expect(prices(store)).toEqual(expected(taxed));
        expect(generalOf(store)).toBe(restoredGeneral);
        expect(store.getState().rowSet.context.withTax).toBe(true);
        expect(store.getState().rowSet.context.taxUnknown).toBe(false);
    });

    it('обратный случай: пользователь с налогом, сделка без налога, запись без налога', async () => {
        for (const writeFlag of [true, false]) {
            const store = makeStore(NO_TAX);
            await restore(store, makeRecord(false, writeFlag));
            const restoredGeneral = generalOf(store);
            coldStart(store, WITH_TAX);
            expect(prices(store)).toEqual(expected(plain));
            expect(generalOf(store)).toBe(restoredGeneral);
        }
    });

    it('тёплый кэш: портал раньше списка поставщиков, слепок раньше или позже', async () => {
        for (const restoreFirst of [true, false]) {
            const store = makeStore(WITH_TAX);
            portalLoaded(store);
            if (restoreFirst) await restore(store, makeRecord(true, false));
            providerArrives(store, NO_TAX);
            if (!restoreFirst) await restore(store, makeRecord(true, false));
            expect(prices(store)).toEqual(expected(taxed));
            expect(store.getState().documentProvider.current?.id).toBe(WITH_TAX.id);
        }
    });

    it('портал упал: налог принят по выбранному поставщику', async () => {
        const store = makeStore(WITH_TAX);
        await restore(store, makeRecord(true, false));
        providerArrives(store, WITH_TAX);
        portalFailed(store);
        expect(prices(store)).toEqual(expected(taxed));
        expect(store.getState().rowSet.context.taxUnknown).toBe(false);
    });

    it('пустой список поставщиков: ничего не пересчитывается', async () => {
        const store = makeStore();
        await restore(store, makeRecord(true, true));
        const restoredGeneral = generalOf(store);
        store.dispatch(documentProvidertAC.setFetched({ providers: [], currentId: null }));
        portalLoaded(store);
        expect(generalOf(store)).toBe(restoredGeneral);
        expect(store.getState().rowSet.context.withTax).toBe(true);
    });

    it('строка, добавленная до прихода поставщика при неизвестном налоге, получает налог', async () => {
        const store = makeStore(WITH_TAX);
        await restore(store, makeRecord(true, false));
        // менеджер успел добавить строку: налог контекста ещё false
        store.dispatch(rowSetActions.upsertRow(makeRow('late', ABON.code, false)));
        providerArrives(store, NO_TAX);
        portalLoaded(store);
        const rows = store.getState().rowSet.general.rows;
        expect(rows.find(row => row.key === 'late')!.price.base).toBe(makeRow('late', ABON.code, true).price.base);
        expect(rows.find(row => row.key === 'abon')!.price.base).toBe(expected(taxed).abon);
        expect(rows.find(row => row.key === 'lic')!.price.base).toBe(expected(plain).lic);
    });

    it('два restore подряд с разными признаками: второй ставит свой налог и сверяется с поставщиком', async () => {
        const store = makeStore(WITH_TAX);
        portalLoaded(store);
        providerArrives(store, WITH_TAX);
        await restore(store, makeRecord(true, true));
        expect(prices(store)).toEqual(expected(taxed));
        await restore(store, makeRecord(false, true));
        expect(prices(store)).toEqual(expected(taxed));
        await restore(store, makeRecord(true, false));
        expect(prices(store)).toEqual(expected(taxed));
        expect(store.getState().rowSet.context.taxUnknown).toBe(false);
    });

    it('сохранил, открыл: признак пишется при известном налоге и пропускается при неизвестном', async () => {
        const store = makeStore(WITH_TAX);
        portalLoaded(store);
        providerArrives(store, WITH_TAX);
        await restore(store, makeRecord(true, true));
        const state = () => store.getState() as unknown as RootState;
        expect(buildCurrentSnapshotV2(state())?.withTax).toBe(true);
        expect(JSON.parse(buildLibrarySnapshot(state())!.rows!).withTax).toBe(true);

        const unknown = makeStore(WITH_TAX);
        await restore(unknown, makeRecord(true, false));
        const unknownState = () => unknown.getState() as unknown as RootState;
        expect('withTax' in (buildCurrentSnapshotV2(unknownState()) ?? {})).toBe(false);
        expect('withTax' in JSON.parse(buildLibrarySnapshot(unknownState())!.rows!)).toBe(false);
    });
});

describe('налог и поставщик, которого помнит слепок сделки', () => {
    const generalOf = (store: Store) => store.getState().rowSet.general;
    const currentIdOf = (store: Store) => store.getState().documentProvider.current?.id;

    it('слепок с поставщиком и налогом раньше портала, пользователь без налога: ни одного пересчёта', async () => {
        const store = makeStore();
        await restoreDeal(store, makeRecord(true, true, WITH_TAX));
        const restoredGeneral = generalOf(store);
        providerArrives(store, NO_TAX);
        portalLoaded(store);
        expect(prices(store)).toEqual(expected(taxed));
        expect(generalOf(store)).toBe(restoredGeneral);
        expect(currentIdOf(store)).toBe(WITH_TAX.id);
    });

    it('портал и поставщики раньше слепка: поставщик слепка ставится до строк, круга ÷1.05 / ×1.05 нет', async () => {
        const store = makeStore();
        providerArrives(store, NO_TAX);
        portalLoaded(store);
        await restoreDeal(store, makeRecord(true, true, WITH_TAX));
        const restoredGeneral = generalOf(store);
        expect(prices(store)).toEqual(expected(taxed));
        expect(currentIdOf(store)).toBe(WITH_TAX.id);
        // повторный приход списка и портала ничего не пересчитывает
        providerArrives(store, NO_TAX);
        portalLoaded(store);
        expect(generalOf(store)).toBe(restoredGeneral);
        expect(currentIdOf(store)).toBe(WITH_TAX.id);
    });

    it('список, слепок, потом портал: цены как в слепке', async () => {
        const store = makeStore();
        providerArrives(store, NO_TAX);
        await restoreDeal(store, makeRecord(true, true, WITH_TAX));
        const restoredGeneral = generalOf(store);
        portalLoaded(store);
        expect(prices(store)).toEqual(expected(taxed));
        expect(generalOf(store)).toBe(restoredGeneral);
    });

    it('поле сделки сильнее слепка: пересчёт ровно один раз, на налог поставщика сделки', async () => {
        const store = makeStore(NO_TAX);
        await restoreDeal(store, makeRecord(true, true, WITH_TAX));
        providerArrives(store, WITH_TAX);
        portalLoaded(store);
        expect(currentIdOf(store)).toBe(NO_TAX.id);
        expect(prices(store)).toEqual(expected(plain));
        expect(store.getState().rowSet.context.withTax).toBe(false);
    });

    it('вариант или заготовка со своим поставщиком: поставщик не меняется, цены пересчитаны на текущего один раз', async () => {
        const store = makeStore();
        providerArrives(store, NO_TAX);
        portalLoaded(store);
        await restore(store, makeRecord(true, true, WITH_TAX));
        expect(currentIdOf(store)).toBe(NO_TAX.id);
        expect(prices(store)).toEqual(expected(plain));
    });
});
