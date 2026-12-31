import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
    type Middleware,
} from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { catalogReducer } from '@/modules/entities/catalog';
import { complectVariantReducer } from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { contractDocumentReducer } from '@/modules/entities/contract-document/model/ContractDocumentSlice';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { offerPdfReducer } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { portalReducer } from '@/modules/entities/portal';
import { documentProviderReducer } from '@/modules/entities/provider';
import { findMainRow, rowSetActions, rowSetReducer } from '@/modules/entities/row-set';
import { serviceOfferActions, serviceOfferReducer } from '@/modules/entities/service-offer';
import {
    parseSnapshotV2,
    restoreSnapshot,
    saveSnapshot,
    serializeV2,
    snapshotActions,
    snapshotReducer,
    type InvoiceNumberOwner,
    type SnapshotStatus,
    type SnapshotV2,
} from '@/modules/entities/snapshot';
import { findInnerDeal } from '@/modules/entities/snapshot/lib/api/inner-deal-find-helper';
import type { SnapshotUpsertDto } from '@/modules/entities/snapshot/model/dto';
import { supplyReportReducer } from '@/modules/entities/supply-report-document/model/SupplyReportSlice';
import { setupInvoiceOwnerListener } from '../invoice-owner.listener';
import { setupVariantListeners } from '../variants.listener';

/**
 * Поставщик номера счёта уходит в слепок сделки сразу, и меняется в записи
 * только он. Сервер заменён таблицей в памяти: проверяется то, что в ней лежит.
 */

const mocks = vi.hoisted(() => ({
    innerDealFind: vi.fn(),
    innerDealUpsert: vi.fn(),
    ensureFirstVariant: vi.fn(),
    syncOpenComplectVariant: vi.fn(),
}));
vi.mock('@workspace/nest-konstructor-api', async importOriginal => {
    const original = await importOriginal<typeof import('@workspace/nest-konstructor-api')>();
    return {
        ...original,
        // дописывание записи идёт через customAxios: у него свой предел ожидания
        customAxios: (config: { method: string; params?: unknown; data?: unknown }) =>
            config.method === 'POST' ? mocks.innerDealUpsert(config.data) : mocks.innerDealFind(config.params),
        getKonstructorDeal: () => ({
            ...original.getKonstructorDeal(),
            innerDealFind: mocks.innerDealFind,
            innerDealUpsert: mocks.innerDealUpsert,
        }),
    };
});
vi.mock('@/modules/entities/complect-variant', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/complect-variant')>()),
    ensureFirstVariant: mocks.ensureFirstVariant,
    syncOpenComplectVariant: mocks.syncOpenComplectVariant,
}));

const OWNER: InvoiceNumberOwner = { number: 'Г1-16', providerId: '1' };
const NEXT_OWNER: InvoiceNumberOwner = { number: 'Г2-7', providerId: '2' };

const STATE = rootStateWithVariants([], []);
const { domain: DOMAIN } = STATE.app;
const DEAL_ID = STATE.app.dealId as number;
const OTHER_DEAL_ID = DEAL_ID + 1;
const EDITED_PRICE = 777;

/** Запись сделки на сервере: сборка до правок менеджера, черновик, свой автор и время. */
const recordedSnapshot = (patch: Partial<SnapshotV2> = {}): SnapshotV2 => ({
    ...serializeV2({
        state: {
            regionCode: 'stv',
            contractCode: null,
            supplyCode: null,
            general: STATE.rowSet.general,
            alternative: [],
            templateId: 12,
            rqId: 4,
            pdf: null,
            provider: { id: '1', name: 'Гарант-Сервис' },
            documents: { supplyReport: { invoice_number: '№ 5' } },
        },
        dealId: DEAL_ID,
        domain: DOMAIN,
        userId: 9,
        savedAt: '2026-12-20T00:00:00.000Z',
    }),
    ...patch,
});

type ServerRow = Partial<SnapshotUpsertDto>;
/** Записи сервера: ключ — сделка и период сервисного отдела. */
let rows: Map<string, ServerRow>;
const keyOf = (dealId: number, serviceSmartId?: number | null) => `${dealId}:${serviceSmartId ?? ''}`;
const putRow = (row: ServerRow) => rows.set(keyOf(row.dealId as number, row.serviceSmartId), row);
const putSnapshot = (snapshot: SnapshotV2, row: ServerRow = {}) =>
    putRow({ dealId: DEAL_ID, userId: snapshot.userId, rows: JSON.stringify(snapshot), ...row });
const storedSnapshot = (dealId = DEAL_ID) => parseSnapshotV2(rows.get(keyOf(dealId))?.rows);
const priceOf = (snapshot: SnapshotV2 | null) => snapshot && findMainRow(snapshot.general)?.price.current;
/** Как JSON вернётся с сервера. */
const asStored = (snapshot: SnapshotV2): unknown => JSON.parse(JSON.stringify(snapshot));

const makeStore = (status: SnapshotStatus = 'restored', dealId: number | null = DEAL_ID) => {
    const listenerMiddleware = createListenerMiddleware();
    const { portal, documentProvider, catalog, rowSet, offerPdf, offerDocument, supplyReport, serviceOffer, complectVariant } =
        STATE;
    const actions: string[] = [];
    const recorder: Middleware = () => next => action => {
        actions.push((action as { type: string }).type);
        return next(action);
    };
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            portal: portalReducer,
            documentProvider: documentProviderReducer,
            snapshot: snapshotReducer,
            catalog: catalogReducer,
            rowSet: rowSetReducer,
            offerPdf: offerPdfReducer,
            offerDocument: offerDocumentReducer,
            supplyReport: supplyReportReducer,
            serviceOffer: serviceOfferReducer,
            complectVariant: complectVariantReducer,
            contractDocument: contractDocumentReducer,
        }),
        preloadedState: {
            app: { ...STATE.app, dealId },
            portal,
            documentProvider,
            snapshot: { ...STATE.snapshot, status },
            catalog,
            rowSet,
            offerPdf,
            offerDocument,
            supplyReport,
            serviceOffer,
            complectVariant,
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(recorder, listenerMiddleware.middleware),
    });
    setupInvoiceOwnerListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupVariantListeners(listenerMiddleware as ListenerMiddlewareInstance);
    // тип полного стора нужен только для dispatch thunk'ов: срезов здесь меньше
    return { store: store as unknown as AppStore, actions };
};
type Store = ReturnType<typeof makeStore>['store'];

const owned = (store: Store, owner: InvoiceNumberOwner = OWNER) => store.dispatch(snapshotActions.invoiceNumberOwned(owner));
const editPrice = (store: Store, current: number = EDITED_PRICE) => {
    const main = findMainRow(store.getState().rowSet.general)!;
    store.dispatch(rowSetActions.upsertRow({ ...main, price: { ...main.price, current } }));
};
const settle = async () => {
    for (let step = 0; step < 5; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};
/** Запрос, который тест отпускает сам. */
const gate = () => {
    let open!: () => void;
    const opened = new Promise<void>(resolve => {
        open = resolve;
    });
    return { open, opened };
};

const readRow = async (params: { dealId: number; serviceSmartId?: number }) => {
    const exact = rows.get(keyOf(params.dealId, params.serviceSmartId));
    // как бэк: без периода годится любая запись сделки
    const row = exact ?? (params.serviceSmartId ? undefined : [...rows.values()].find(item => item.dealId === params.dealId));
    return { found: Boolean(row), deal: row ?? null };
};
const writeRow = async (dto: SnapshotUpsertDto) => {
    putRow(dto);
};

beforeEach(() => {
    rows = new Map();
    vi.resetAllMocks();
    mocks.innerDealFind.mockImplementation(readRow);
    mocks.innerDealUpsert.mockImplementation(writeRow);
    mocks.ensureFirstVariant.mockReturnValue(() => Promise.resolve());
    mocks.syncOpenComplectVariant.mockReturnValue(() => Promise.resolve(true));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('поставщик номера счёта → слепок сделки', () => {
    it('несохранённые правки цен в запись не попадают: в ней меняется только пара', async () => {
        const recorded = recordedSnapshot({ invoiceNumberOwner: NEXT_OWNER });
        putSnapshot(recorded);
        const { store } = makeStore();
        editPrice(store);

        owned(store);
        await settle();

        expect(mocks.innerDealUpsert).toHaveBeenCalledTimes(1);
        expect(storedSnapshot()).toEqual(asStored({ ...recorded, invoiceNumberOwner: OWNER }));
        expect(rows.get(keyOf(DEAL_ID))).toMatchObject({ userId: 9, templateId: 12, serviceSmartId: null });
    });

    it('статус сохранения не меняется, вариант не заводится и не пишется', async () => {
        putSnapshot(recordedSnapshot());
        const { store, actions } = makeStore();

        owned(store);
        await settle();

        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
        expect(store.getState().snapshot.saveStatus).toBe('idle');
        expect(actions.filter(type => type.startsWith('snapshot/'))).toEqual([snapshotActions.invoiceNumberOwned.type]);
        expect(mocks.ensureFirstVariant).not.toHaveBeenCalled();
        expect(mocks.syncOpenComplectVariant).not.toHaveBeenCalled();
    });

    it('«Следующий период»: пара ложится в его запись, сборка в ней прежняя, запись сделки не меняется', async () => {
        const recorded = recordedSnapshot();
        const period = recordedSnapshot({ serviceSmartId: 55, savedAt: '2026-12-21T00:00:00.000Z' });
        putSnapshot(recorded);
        putSnapshot(period, { serviceSmartId: 55 });
        const { store } = makeStore();
        store.dispatch(appActions.setDepartment(APP_DEP.SERVICE));
        store.dispatch(serviceOfferActions.periodOpened({ mode: 'smart', hasSnapshot: true, smartId: 55, fields: [], values: {} }));
        editPrice(store);

        owned(store);
        await settle();

        expect(storedSnapshot()).toEqual(asStored(recorded));
        expect(parseSnapshotV2(rows.get(keyOf(DEAL_ID, 55))?.rows)).toEqual(
            asStored({ ...period, invoiceNumberOwner: OWNER }),
        );
    });

    it('«Следующий период» без элемента смарта: записи у него ещё нет, запись сделки не меняется', async () => {
        const recorded = recordedSnapshot();
        putSnapshot(recorded);
        const { store } = makeStore();
        store.dispatch(appActions.setDepartment(APP_DEP.SERVICE));
        store.dispatch(serviceOfferActions.periodOpened({ mode: 'smart', hasSnapshot: false, smartId: null, fields: [], values: {} }));

        owned(store);
        await settle();

        expect(storedSnapshot()).toEqual(asStored(recorded));
        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
    });

    it('у сделки есть только запись периода: чужая сборка записью сделки не становится', async () => {
        putSnapshot(recordedSnapshot({ serviceSmartId: 55 }), { serviceSmartId: 55 });
        const { store } = makeStore();

        owned(store);
        await settle();

        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
    });

    it('слепок скопирован из другой сделки: пишется в открытую, автор записи прежний', async () => {
        putSnapshot(recordedSnapshot({ dealId: 555, serviceSmartId: 66 }), { userId: 21 });
        const { store } = makeStore();

        owned(store);
        await settle();

        expect([...rows.keys()]).toEqual([keyOf(DEAL_ID)]);
        expect(rows.get(keyOf(DEAL_ID))?.userId).toBe(21);
        expect(storedSnapshot()).toMatchObject({ dealId: DEAL_ID, serviceSmartId: null, invoiceNumberOwner: OWNER });
    });

    it.each<SnapshotStatus>(['idle', 'loading', 'error', 'none'])('слепок в сторе %s: пара дописана в запись сервера', async status => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore(status);

        owned(store);
        await settle();

        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
    });

    it('пара из слепка при входе: один запрос на чтение слепка, записи нет', async () => {
        putSnapshot(recordedSnapshot({ invoiceNumberOwner: OWNER }));
        const { store } = makeStore('idle');

        await store.dispatch(restoreSnapshot({ domain: DOMAIN, dealId: DEAL_ID }));
        await settle();

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(OWNER);
        expect(mocks.innerDealFind).toHaveBeenCalledTimes(1);
        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
    });

    it('слепок дочитан после новой пары: пара сессии остаётся', async () => {
        const { store } = makeStore('loading');
        owned(store);
        store.dispatch(snapshotActions.invoiceOwnerRestored(NEXT_OWNER));
        await settle();

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(OWNER);
    });

    it('та же пара: запросов нет', async () => {
        putSnapshot(recordedSnapshot({ invoiceNumberOwner: OWNER }));
        const { store } = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerRestored(OWNER));

        owned(store);
        await settle();

        expect(mocks.innerDealFind).not.toHaveBeenCalled();
        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
    });

    it('в записи уже та же пара: перечитали и не пишем', async () => {
        putSnapshot(recordedSnapshot({ invoiceNumberOwner: OWNER }));
        const { store } = makeStore();

        owned(store);
        await settle();

        expect(mocks.innerDealFind).toHaveBeenCalledTimes(1);
        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
    });

    it.each([
        ['слепка нет', () => undefined],
        ['слепок v1', () => putRow({ dealId: DEAL_ID, rows: JSON.stringify({ sets: { general: [] } }) })],
        ['в записи одни настройки', () => putRow({ dealId: DEAL_ID, rows: null })],
    ])('%s: записи нет, пара остаётся в сторе и уходит с сохранением сделки', async (_title, prepare) => {
        prepare();
        const { store } = makeStore();

        owned(store);
        await settle();
        expect(mocks.innerDealUpsert).not.toHaveBeenCalled();
        expect(console.warn).not.toHaveBeenCalled();
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(OWNER);

        await store.dispatch(saveSnapshot());
        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
    });

    it('сделки нет: запросов нет', async () => {
        const { store } = makeStore('idle', null);
        owned(store);
        await settle();
        expect(mocks.innerDealFind).not.toHaveBeenCalled();
    });

    it.each(['innerDealFind', 'innerDealUpsert'] as const)('сбой %s: только предупреждение в консоли', async method => {
        putSnapshot(recordedSnapshot());
        mocks[method].mockReset().mockRejectedValue(new Error('сеть'));
        const { store } = makeStore();

        owned(store);
        await settle();

        expect(console.warn).toHaveBeenCalledTimes(1);
        expect(store.getState().snapshot).toMatchObject({ saveStatus: 'idle', saveError: null, invoiceNumberOwner: OWNER });
    });

    it('запись читается заново: к чтению, начатому раньше, не присоединяется', async () => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore();
        const earlier = gate();
        mocks.innerDealFind.mockImplementationOnce(() => earlier.opened.then(() => ({ found: false, deal: null })));
        const reading = findInnerDeal({ domain: DOMAIN, dealId: DEAL_ID });

        owned(store);
        await settle();

        expect(mocks.innerDealFind).toHaveBeenCalledTimes(2);
        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
        earlier.open();
        await reading;
    });
});

describe('порядок с сохранением сделки', () => {
    it('сохранение в пути: пара дописывается в новую сборку', async () => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore();
        const saveGate = gate();
        mocks.innerDealUpsert.mockImplementationOnce((dto: SnapshotUpsertDto) => saveGate.opened.then(() => writeRow(dto)));
        editPrice(store);
        const saving = store.dispatch(saveSnapshot());

        owned(store);
        await settle();
        expect(mocks.innerDealFind).not.toHaveBeenCalled();

        saveGate.open();
        expect(await saving).toBe(true);
        await settle();
        expect(priceOf(storedSnapshot())).toBe(EDITED_PRICE);
        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
    });

    it('сохранение началось, пока запись читалась: новая сборка не затирается прочитанной', async () => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore();
        const readGate = gate();
        const before = await readRow({ dealId: DEAL_ID });
        mocks.innerDealFind.mockImplementationOnce(() => readGate.opened.then(() => before));
        owned(store);
        await settle();

        editPrice(store);
        expect(await store.dispatch(saveSnapshot())).toBe(true);
        readGate.open();
        await settle();

        expect(priceOf(storedSnapshot())).toBe(EDITED_PRICE);
        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
    });

    it('пара в пути: сохранение ложится после неё, тело собрано в момент вызова', async () => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore();
        const ownerGate = gate();
        mocks.innerDealUpsert.mockImplementationOnce((dto: SnapshotUpsertDto) => ownerGate.opened.then(() => writeRow(dto)));
        owned(store);
        await settle();

        editPrice(store);
        const saving = store.dispatch(saveSnapshot());
        editPrice(store, 1);
        await settle();
        expect(mocks.innerDealUpsert).toHaveBeenCalledTimes(1);
        expect(store.getState().snapshot.saveStatus).toBe('saving');

        ownerGate.open();
        expect(await saving).toBe(true);
        expect(mocks.innerDealUpsert).toHaveBeenCalledTimes(2);
        expect(priceOf(storedSnapshot())).toBe(EDITED_PRICE);
        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
    });

    it('несколько меток подряд: в записи остаётся последняя', async () => {
        putSnapshot(recordedSnapshot());
        const { store } = makeStore();

        owned(store);
        owned(store, { number: 'Г3-1', providerId: '3' });
        owned(store, NEXT_OWNER);
        await settle();

        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(NEXT_OWNER);
    });

    it('открыли другую сделку: пара уходит в ту, для которой получена', async () => {
        const other = recordedSnapshot({ dealId: OTHER_DEAL_ID });
        putSnapshot(recordedSnapshot());
        putSnapshot(other, { dealId: OTHER_DEAL_ID });
        const { store } = makeStore();
        const readGate = gate();
        mocks.innerDealFind.mockImplementationOnce(params => readGate.opened.then(() => readRow(params)));
        owned(store);
        await settle();

        store.dispatch(appActions.setDealId(OTHER_DEAL_ID));
        owned(store, NEXT_OWNER);
        readGate.open();
        await settle();

        expect(storedSnapshot()?.invoiceNumberOwner).toEqual(OWNER);
        expect(storedSnapshot(OTHER_DEAL_ID)).toEqual(asStored({ ...other, invoiceNumberOwner: NEXT_OWNER }));
    });
});
