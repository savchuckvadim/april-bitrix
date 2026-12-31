import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type UnknownAction,
} from '@reduxjs/toolkit';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComplectVariantRecordDto } from '@/modules/entities/complect-variant';
import type { KRow, RowSet } from '@/modules/entities/row-set/model/types';
import type { RootState } from '../store';

/**
 * Автосоздание варианта на настоящих слайсах и слушателях: подменены только
 * сетевые помощники (варианты, слепок сделки, товарные строки).
 */
const mocks = vi.hoisted(() => ({
    createItem: vi.fn(),
    saveRecord: vi.fn(),
    listRecords: vi.fn(),
    listItems: vi.fn(),
    getComposition: vi.fn(),
    saveComposition: vi.fn(),
    writeProductRows: vi.fn(),
    saveSnapshot: vi.fn(),
    saveDealBeforeDocument: vi.fn<() => Promise<void>>(),
}));

// вне Битрикса, с каким бы окружением ни запустили тесты: уход окна в сделку проверяет document-run.test
vi.mock('../../consts/app-global', async importOriginal => ({
    ...(await importOriginal<typeof import('../../consts/app-global')>()),
    IS_PROD: false,
}));

// сохранение сделки перед документом проверяет deal-save-before-document.test: здесь важен порядок шагов
vi.mock('@/modules/features/deal-send/model/deal-send-thunk', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/features/deal-send/model/deal-send-thunk')>()),
    saveDealBeforeDocument: () => async () => mocks.saveDealBeforeDocument(),
}));

vi.mock('@/modules/entities/complect-variant/lib/api/complect-variant-helper', () => ({
    ComplectVariantHelper: class {
        createItem = mocks.createItem;
        saveRecord = mocks.saveRecord;
        listRecords = mocks.listRecords;
        listItems = mocks.listItems;
        getComposition = mocks.getComposition;
        saveComposition = mocks.saveComposition;
        writeProductRows = mocks.writeProductRows;
    },
}));
vi.mock('@/modules/entities/snapshot/lib/api/snapshot-helper', () => ({
    hasSnapshotApi: true,
    SnapshotHelper: class {
        saveSnapshot = mocks.saveSnapshot;
    },
}));
vi.mock('@/modules/entities/row-set/lib/bitrix/build-product-rows.util', () => ({
    buildProductRows: () => [],
}));

const DOMAIN = 'portal.bitrix24.ru';
const DEAL_ID = 7;

const mainRow = {
    key: 'main',
    setId: 'general',
    role: 'main',
    productType: 'garant',
    refs: { complectCode: 'office', supplyCode: 'internet_1', contractCode: '12' },
    names: { name: 'Гарант-Офис', shortName: 'Гарант-Офис', alternativeName: null },
    price: {
        base: 100,
        current: 100,
        quantity: 1,
        month: 100,
        sum: 100,
        measure: { id: 1, code: 1, name: 'Месяц', type: 12 },
        discount: { percent: 1, amount: 0, current: 'percent' },
    },
} as KRow;
const general: RowSet = { id: 'general', kind: 'general', rows: [mainRow], collapsed: false };

const record = (variantSmartId: number): ComplectVariantRecordDto =>
    ({ id: variantSmartId, variantSmartId, rows: '' }) as ComplectVariantRecordDto;

/** Модули грузятся после подмены помощников и в порядке, который задаёт стор (иначе циклы слайсов падают на импорте). */
let m: Awaited<ReturnType<typeof loadModules>>;
const loadModules = async () => {
    await import('../store');
    return {
        ...(await import('@/modules/entities/row-set/model/RowSetSlice')),
        ...(await import('@/modules/entities/complect-variant')),
        ...(await import('@/modules/entities/portal')),
        ...(await import('@/modules/entities/snapshot')),
        catalogReducer: (await import('@/modules/entities/catalog')).catalogReducer,
        serviceOfferReducer: (await import('@/modules/entities/service-offer')).serviceOfferReducer,
        offerPdfReducer: (await import('@/modules/entities/offer-pdf/model/OfferPdfSlice')).offerPdfReducer,
        documentProviderReducer: (await import('@/modules/entities/provider/model/DocumentProviderSlice'))
            .documentProviderReducer,
        // слепок сделки несёт черновик блока «Поставка»
        supplyReportReducer: (await import('@/modules/entities/supply-report-document/model/SupplyReportSlice'))
            .supplyReportReducer,
        // и поля, которым в смарте следующего периода места нет
        contractDocumentReducer: (await import('@/modules/entities/contract-document/model/ContractDocumentSlice'))
            .contractDocumentReducer,
        ...(await import('../AppSlice')),
        runDocumentToDeal: (await import('../document-run.thunk')).runDocumentToDeal,
        setupVariantListeners: (await import('../listeners/variants.listener')).setupVariantListeners,
    };
};
let combined: (state: object | undefined, action: UnknownAction) => object;

beforeAll(async () => {
    m = await loadModules();
    combined = combineReducers({
        app: m.appReducer,
        portal: m.portalReducer,
        catalog: m.catalogReducer,
        rowSet: m.rowSetReducer,
        snapshot: m.snapshotReducer,
        complectVariant: m.complectVariantReducer,
        serviceOffer: m.serviceOfferReducer,
        offerPdf: m.offerPdfReducer,
        documentProvider: m.documentProviderReducer,
        supplyReport: m.supplyReportReducer,
        contractDocument: m.contractDocumentReducer,
    });
}, 120_000);

/** Стор со слушателями вариантов; сделка, портал со смартом, сборка с главной строкой, список загружен. */
const makeStore = (options: { listReady?: boolean } = {}) => {
    const { listReady = true } = options;
    const listeners = createListenerMiddleware();
    const store = configureStore({
        reducer: (state: RootState | undefined, action: UnknownAction) =>
            combined(state, action) as RootState,
        middleware: getDefault => getDefault().prepend(listeners.middleware),
    });
    m.setupVariantListeners(listeners);
    store.dispatch(
        m.appActions.setAppData({
            domain: DOMAIN,
            dealId: DEAL_ID,
            user: { ID: '1' },
            deal: null,
            company: null,
        } as never),
    );
    store.dispatch(
        m.setPortal({
            smarts: [{ type: 'complect_variant', entityTypeId: 5 }],
        } as never),
    );
    store.dispatch(m.rowSetActions.setContext({ regionCode: '77' }));
    store.dispatch(m.rowSetActions.restore({ general, alternative: [] }));
    if (listReady) {
        store.dispatch(m.complectVariantActions.loaded({ records: [], composition: null }));
        store.dispatch(m.complectVariantActions.itemsLoaded([]));
    }
    return store;
};

const settle = async () => {
    for (let step = 0; step < 10; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};

describe('автосоздание варианта: слушатели и сохранение сделки', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.createItem.mockImplementation(async (_type: number, _deal: number, title: string) => ({
            id: 41,
            title,
            stageId: 'DT5_1:NEW',
        }));
        mocks.saveRecord.mockImplementation(async (_snapshot: unknown, id: number) => record(id));
        mocks.saveComposition.mockResolvedValue(undefined);
        mocks.writeProductRows.mockResolvedValue(undefined);
        mocks.saveSnapshot.mockResolvedValue(undefined);
    });

    it('одно сохранение сделки даёт один createItem и не запускает цикл сохранений', async () => {
        const store = makeStore();

        await store.dispatch(m.saveSnapshot());
        await settle();

        expect(mocks.createItem).toHaveBeenCalledTimes(1);
        // слепок сделки записан один раз: автосоздание повторного слепка не делает
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(store.getState().complectVariant.openVariantSmartId).toBe(41);
        expect(store.getState().complectVariant.records).toHaveLength(1);
        expect(store.getState().complectVariant.status).toBe('ready');
    });

    it('сохранён только черновик документа (вариант ведёт вызвавший): новый вариант не заводится', async () => {
        const store = makeStore();

        await store.dispatch(m.saveSnapshot({ variantsWrittenByCaller: true }));
        await settle();
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(mocks.createItem).not.toHaveBeenCalled();

        await store.dispatch(m.saveSnapshot());
        await settle();
        expect(mocks.createItem).toHaveBeenCalledTimes(1);
    });

    it('два saveDone подряд не дают двух вариантов', async () => {
        const store = makeStore();

        store.dispatch(m.snapshotActions.saveDone());
        store.dispatch(m.snapshotActions.saveDone());
        await settle();
        store.dispatch(m.snapshotActions.saveDone());
        await settle();

        expect(mocks.createItem).toHaveBeenCalledTimes(1);
    });

    it('сбой записи после создания элемента: следующее сохранение берёт тот же элемент', async () => {
        mocks.saveRecord.mockRejectedValueOnce(new Error('сеть'));
        const store = makeStore();

        store.dispatch(m.snapshotActions.saveDone());
        await settle();
        store.dispatch(m.snapshotActions.saveDone());
        await settle();
        store.dispatch(m.snapshotActions.saveDone());
        await settle();

        expect(mocks.createItem).toHaveBeenCalledTimes(1);
        expect(store.getState().complectVariant.records).toHaveLength(1);
    });

    it('во время документного прогона saveDone ничего не создаёт', async () => {
        const store = makeStore();
        store.dispatch(m.appActions.setBusy('Формирую КП…'));

        store.dispatch(m.snapshotActions.saveDone());
        await settle();

        expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it('runDocumentToDeal дожидается создания варианта до задачи', async () => {
        const store = makeStore();
        const seen: Array<number | null> = [];

        const ok = await store.dispatch(
            m.runDocumentToDeal('Формирую КП…', async () => {
                seen.push(store.getState().complectVariant.openVariantSmartId);
                return true;
            }),
        );

        expect(ok).toBe(true);
        expect(seen).toEqual([41]);
        expect(mocks.createItem).toHaveBeenCalledTimes(1);
    });

    it('runDocumentToDeal: вариант → сохранение сделки → документ', async () => {
        const store = makeStore();
        const steps: string[] = [];
        mocks.saveDealBeforeDocument.mockImplementationOnce(async () => {
            steps.push(`сделка при варианте ${store.getState().complectVariant.openVariantSmartId}`);
        });

        await store.dispatch(
            m.runDocumentToDeal('Формирую КП…', async () => {
                steps.push('документ');
                return true;
            }),
        );

        expect(steps).toEqual(['сделка при варианте 41', 'документ']);
    });

    it('сбой создания документ не останавливает: задача выполняется, тост поставлен', async () => {
        mocks.createItem.mockRejectedValue(new Error('Битрикс недоступен'));
        const store = makeStore();
        const task = vi.fn(async () => true);

        const ok = await store.dispatch(m.runDocumentToDeal('Формирую КП…', task));

        expect(ok).toBe(true);
        expect(task).toHaveBeenCalledTimes(1);
        expect(store.getState().complectVariant.notice?.kind).toBe('error');
    });

    it('сделка из компании: saveDone пришёл до списка вариантов, вариант заводится по приходу списка', async () => {
        const store = makeStore({ listReady: false });

        await store.dispatch(m.saveSnapshot());
        await settle();
        expect(mocks.createItem).not.toHaveBeenCalled();

        store.dispatch(m.complectVariantActions.loaded({ records: [], composition: null }));
        await settle();

        expect(mocks.createItem).toHaveBeenCalledTimes(1);
    });

    it('обычный старт: список пришёл, сохранения не было — запросов нет', async () => {
        const store = makeStore({ listReady: false });

        store.dispatch(m.complectVariantActions.loaded({ records: [], composition: null }));
        await settle();

        expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it('вариант, открытый входом, оказался закрытым: указатель снят, сборка осталась, тост поставлен', async () => {
        const store = makeStore({ listReady: false });
        store.dispatch(m.complectVariantActions.loaded({ records: [record(11)], composition: null }));
        store.dispatch(m.complectVariantActions.autoOpenVariant(11));

        store.dispatch(
            m.complectVariantActions.itemsLoaded([{ id: 11, title: 'А', stageId: 'DT5_1:REJECTED' }]),
        );
        await settle();

        const state = store.getState();
        expect(state.complectVariant.openVariantSmartId).toBeNull();
        expect(state.complectVariant.notice?.text).toBe('Вариант «А» закрыт: выберите вариант');
        expect(state.rowSet.general.rows).toHaveLength(1);
    });

    it('вариант, открытый менеджером явно, закрытая стадия не снимает', async () => {
        const store = makeStore({ listReady: false });
        store.dispatch(m.complectVariantActions.loaded({ records: [record(11)], composition: null }));
        store.dispatch(m.complectVariantActions.autoOpenVariant(11));
        store.dispatch(m.complectVariantActions.setOpenVariant(11));

        store.dispatch(
            m.complectVariantActions.itemsLoaded([{ id: 11, title: 'А', stageId: 'DT5_1:REJECTED' }]),
        );
        await settle();

        expect(store.getState().complectVariant.openVariantSmartId).toBe(11);
    });

    it('незакрытый автооткрытый вариант остаётся открытым', async () => {
        const store = makeStore({ listReady: false });
        store.dispatch(m.complectVariantActions.loaded({ records: [record(11)], composition: null }));
        store.dispatch(m.complectVariantActions.autoOpenVariant(11));

        store.dispatch(
            m.complectVariantActions.itemsLoaded([{ id: 11, title: 'А', stageId: 'DT5_1:DRAFT' }]),
        );
        await settle();

        expect(store.getState().complectVariant.openVariantSmartId).toBe(11);
        expect(store.getState().complectVariant.notice).toBeNull();
    });
});
