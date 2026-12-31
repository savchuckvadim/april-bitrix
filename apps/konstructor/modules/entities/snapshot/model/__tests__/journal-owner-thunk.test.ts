import { configureStore, createListenerMiddleware, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import { setupInvoiceOwnerListener } from '@/modules/app/model/listeners/invoice-owner.listener';
import type { AppStore } from '@/modules/app/model/store';
import type { DealInvoice } from '../../../deal-invoice/model';
import { makeInvoice } from '../../../deal-invoice/lib/__tests__/fixtures';
import { offerDocumentReducer } from '../../../offer-document/model/OfferDocumentSlice';
import {
    selectDealInvoiceNumberForProvider,
    selectDealInvoiceNumberOwner,
} from '../../../offer-document/lib/select-invoice';
import { portalReducer, setPortal } from '../../../portal/model/PortalSlice';
import type { Portal } from '../../../portal';
import { documentProvidertAC, documentProviderReducer } from '../../../provider/model/DocumentProviderSlice';
import type { Provider } from '../../../provider';
import { readStoredInvoiceOwners, storeInvoiceOwner } from '../../lib/invoice-owner-storage.util';
import { settleInvoiceOwner } from '../ConfirmOwnerThunk';
import { persistDealProvider } from '../InvoiceOwnerThunk';
import { adoptJournalInvoiceOwner, resolveInvoiceOwnerByJournal, selectJournalInvoiceNumber } from '../JournalOwnerThunk';
import { snapshotActions, snapshotReducer } from '../SnapshotSlice';
import type { InvoiceNumberOwner } from '../types';

/**
 * Журнал счетов главнее любой пары «номер — поставщик»: слепка, браузера и
 * догадки. Опознал поставщика — пара ложится как подтверждённая, и запись
 * слепка, прочитанная позже, её не перебивает.
 */

const mocks = vi.hoisted(() => ({
    list: vi.fn(),
    readOwnDealSnapshot: vi.fn(),
    amendOwnDealSnapshot: vi.fn(),
}));
vi.mock('../../../deal-invoice/lib/api/deal-invoice-helper', () => ({
    DealInvoiceHelper: class {
        list = mocks.list;
    },
}));
vi.mock('../../lib/api/snapshot-helper', () => ({
    SnapshotHelper: class {
        readOwnDealSnapshot = mocks.readOwnDealSnapshot;
        amendOwnDealSnapshot = mocks.amendOwnDealSnapshot;
    },
}));

const DOMAIN = 'd';
const DEAL_ID = 7;
const NUMBER = 'Г2-7';
const NUMBER_KEY = 'UF_CRM_INV_NUMBER';
const SERVICE_INN = '2632000001';
const OFFICE_INN = '2632000002';
/** Пара, которую старая сделка получила от поставщика слепка */
const SNAPSHOT_PAIR: InvoiceNumberOwner = { number: NUMBER, providerId: '1' };
const JOURNAL_PAIR: InvoiceNumberOwner = { number: NUMBER, providerId: '2' };

const provider = (id: string, inn: string): Provider =>
    ({ id, rqId: id, name: `П${id}`, domain: DOMAIN, withTax: false, rq: { inn, fullname: `ООО П${id}`, name: null } }) as unknown as Provider;

const PORTAL = {
    company: { bitrixfields: [] },
    bitrixDeal: { bitrixfields: [{ code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] }] },
} as unknown as Portal;

/** Запись слепка на сервере: поставщик слепка «1» и его пара с номером сделки. */
const RECORD = {
    rows: JSON.stringify({
        schemaVersion: 2,
        dealId: DEAL_ID,
        domain: DOMAIN,
        userId: 9,
        serviceSmartId: null,
        regionCode: null,
        contractCode: null,
        supplyCode: null,
        general: { id: 'g', rows: [] },
        alternative: [],
        templateId: null,
        providerId: '1',
        providerName: 'П1',
        invoiceNumberOwner: SNAPSHOT_PAIR,
        savedAt: '2026-12-20T00:00:00.000Z',
    }),
    userId: 9,
};

interface StoreOptions {
    dealNumber?: string;
    /** Слепок: разобран, не прочитался или ещё грузится */
    snapshot?: 'none' | 'error' | 'loading';
    /** Поставщик слепка: прежняя догадка о владельце номера без пары */
    snapshotProviderId?: string | null;
}

const makeStore = ({
    dealNumber = NUMBER,
    snapshot = 'none',
    snapshotProviderId = '1',
}: StoreOptions = {}): AppStore => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: {
            app: appReducer,
            offerDocument: offerDocumentReducer,
            documentProvider: documentProviderReducer,
            portal: portalReducer,
            snapshot: snapshotReducer,
        },
        middleware: getDefault => getDefault({ serializableCheck: false }).concat(listenerMiddleware.middleware),
    });
    setupInvoiceOwnerListener(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(
        appActions.setAppData({
            domain: DOMAIN,
            dealId: DEAL_ID,
            user: {},
            deal: { ID: String(DEAL_ID), [NUMBER_KEY]: dealNumber },
            company: null,
        } as unknown as InitApp),
    );
    store.dispatch(setPortal(PORTAL));
    store.dispatch(
        documentProvidertAC.setFetched({
            providers: [provider('1', SERVICE_INN), provider('2', OFFICE_INN)],
            currentId: '1',
        }),
    );
    if (snapshotProviderId) store.dispatch(snapshotActions.providerRestored({ id: snapshotProviderId, name: null }));
    store.dispatch(snapshotActions.started());
    if (snapshot === 'none') store.dispatch(snapshotActions.none());
    if (snapshot === 'error') store.dispatch(snapshotActions.failed('сеть'));
    return store as unknown as AppStore;
};

const officeInvoice = (patch: Partial<DealInvoice> = {}): DealInvoice =>
    makeInvoice({ number: NUMBER, dealId: DEAL_ID, providerInn: OFFICE_INN, providerName: 'ООО П2', ...patch });

const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    const promise = new Promise<T>(done => (resolve = done));
    return { promise, resolve };
};

/** Хранилище браузера в node: копия пар проверяется по нему. */
const storage = new Map<string, string>();

beforeEach(() => {
    storage.clear();
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
    });
    mocks.list.mockReset();
    mocks.readOwnDealSnapshot.mockReset();
    mocks.readOwnDealSnapshot.mockResolvedValue(null);
    mocks.amendOwnDealSnapshot.mockReset();
    mocks.amendOwnDealSnapshot.mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('resolveInvoiceOwnerByJournal', () => {
    it('пары нет: журнал назвал поставщика, номер виден только ему', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        const store = makeStore();
        // прежде номер доставался поставщику слепка
        expect(selectDealInvoiceNumberOwner(store.getState())).toBe('1');
        expect(selectDealInvoiceNumberForProvider(store.getState())).toBe(NUMBER);

        await store.dispatch(resolveInvoiceOwnerByJournal());

        expect(mocks.list).toHaveBeenCalledWith({ domain: DOMAIN, dealId: DEAL_ID });
        const { snapshot } = store.getState();
        expect(snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(snapshot.isInvoiceOwnerGuessed).toBe(false);
        expect(snapshot.journalOwnedNumber).toEqual({ dealId: DEAL_ID, number: NUMBER });
        expect(selectDealInvoiceNumberForProvider(store.getState())).toBe('');
        store.dispatch(documentProvidertAC.setCurrent('2'));
        expect(selectDealInvoiceNumberForProvider(store.getState())).toBe(NUMBER);
        // тем же путём, что подтверждение: слушатель пары кладёт её в браузер и сверяется с записью слепка
        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)).toEqual([JOURNAL_PAIR]);
        expect(mocks.readOwnDealSnapshot).toHaveBeenCalledWith(DOMAIN, DEAL_ID, null);
    });

    it('блокер ревью: в записи и браузере пара с поставщиком слепка, журнал знает другого — побеждает журнал', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        mocks.readOwnDealSnapshot.mockResolvedValue(RECORD);
        storeInvoiceOwner(DOMAIN, DEAL_ID, SNAPSHOT_PAIR);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerRestored(SNAPSHOT_PAIR));
        store.dispatch(snapshotActions.invoiceOwnersRemembered(readStoredInvoiceOwners(DOMAIN, DEAL_ID)));
        expect(selectJournalInvoiceNumber(store.getState())).toBe(NUMBER);

        await store.dispatch(resolveInvoiceOwnerByJournal());
        await vi.waitFor(() => expect(mocks.amendOwnDealSnapshot).toHaveBeenCalled());

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(selectDealInvoiceNumberOwner(store.getState())).toBe('2');
        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)[0]).toEqual(JOURNAL_PAIR);
        // запись слепка получила пару журнала
        expect(mocks.amendOwnDealSnapshot.mock.calls[0]?.[0]).toMatchObject({ invoiceNumberOwner: JOURNAL_PAIR });
    });

    it('журнал называет того же владельца — пара не переписывается', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerRestored(JOURNAL_PAIR));

        await store.dispatch(resolveInvoiceOwnerByJournal());

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(store.getState().snapshot.journalOwnedNumber).toEqual({ dealId: DEAL_ID, number: NUMBER });
        expect(mocks.readOwnDealSnapshot).not.toHaveBeenCalled();
        expect(storage.size).toBe(0);
    });

    it('журнал подтвердил догадку: она перестаёт быть догадкой и уходит в браузер', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...JOURNAL_PAIR, isGuess: true }));

        await store.dispatch(resolveInvoiceOwnerByJournal());

        expect(store.getState().snapshot.isInvoiceOwnerGuessed).toBe(false);
        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)).toEqual([JOURNAL_PAIR]);
    });

    it('журнал выключен на портале: ручка отдаёт пустой список — поведение прежнее', async () => {
        mocks.list.mockResolvedValue([]);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerRestored(SNAPSHOT_PAIR));

        await store.dispatch(resolveInvoiceOwnerByJournal());

        expect(mocks.list).toHaveBeenCalledTimes(1);
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(SNAPSHOT_PAIR);
        expect(store.getState().snapshot.journalOwnedNumber).toBeNull();
        expect(mocks.readOwnDealSnapshot).not.toHaveBeenCalled();
        expect(storage.size).toBe(0);
    });

    it('номера нет или слепок ещё грузится — запроса нет', async () => {
        await makeStore({ dealNumber: '  ' }).dispatch(resolveInvoiceOwnerByJournal());
        await makeStore({ snapshot: 'loading' }).dispatch(resolveInvoiceOwnerByJournal());
        expect(mocks.list).not.toHaveBeenCalled();
    });

    it('запрос упал — поведение прежнее, ошибки наружу нет', async () => {
        mocks.list.mockRejectedValue(new Error('сеть'));
        const store = makeStore();
        await expect(store.dispatch(resolveInvoiceOwnerByJournal())).resolves.toBeUndefined();
        expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();
        expect(store.getState().snapshot.journalOwnedNumber).toBeNull();
        expect(selectDealInvoiceNumberOwner(store.getState())).toBe('1');
    });

    it('номера нет в журнале или поставщик не опознан — поведение прежнее', async () => {
        mocks.list.mockResolvedValue([officeInvoice({ number: 'Г2-8' }), officeInvoice({ providerInn: '7700000000' })]);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerRestored(SNAPSHOT_PAIR));
        await store.dispatch(resolveInvoiceOwnerByJournal());
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(SNAPSHOT_PAIR);
        expect(store.getState().snapshot.journalOwnedNumber).toBeNull();
        expect(storage.size).toBe(0);
    });
});

describe('слепок не прочитался (status error)', () => {
    it('журнал назвал владельца: сверять с записью перед сохранением нечего', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        const store = makeStore({ snapshot: 'error' });
        await store.dispatch(resolveInvoiceOwnerByJournal());

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(store.dispatch(settleInvoiceOwner())).toBeNull();
    });

    it('сверка с записью шла раньше и ответила позже журнала — владелец остаётся за журналом', async () => {
        const record = deferred<typeof RECORD>();
        mocks.readOwnDealSnapshot.mockImplementation(() => record.promise);
        mocks.list.mockResolvedValue([officeInvoice()]);
        const store = makeStore({ snapshot: 'error' });
        // менеджер ушёл от поставщика «1»: номер без пары достался ему догадкой
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...SNAPSHOT_PAIR, isGuess: true }));

        const settled = store.dispatch(settleInvoiceOwner());
        expect(settled).not.toBeNull();
        await store.dispatch(resolveInvoiceOwnerByJournal());
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);

        // запись помнит пару поставщика слепка
        record.resolve(RECORD);
        await settled;
        await vi.waitFor(() => expect(mocks.amendOwnDealSnapshot).toHaveBeenCalled());

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(selectDealInvoiceNumberOwner(store.getState())).toBe('2');
        expect(mocks.amendOwnDealSnapshot.mock.calls.at(-1)?.[0]).toMatchObject({ invoiceNumberOwner: JOURNAL_PAIR });
    });

    it('без отметки журнала та же запись владельца меняет (так было и раньше)', async () => {
        mocks.readOwnDealSnapshot.mockResolvedValue(RECORD);
        const store = makeStore({ snapshot: 'error' });
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...JOURNAL_PAIR, isGuess: true }));

        await store.dispatch(settleInvoiceOwner());

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(SNAPSHOT_PAIR);
    });
});

describe('adoptJournalInvoiceOwner', () => {
    it('журнал, прочитанный экраном: пара без второго запроса', () => {
        const store = makeStore();
        expect(store.dispatch(adoptJournalInvoiceOwner([officeInvoice()], { domain: DOMAIN, dealId: DEAL_ID }))).toBe(true);
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(mocks.list).not.toHaveBeenCalled();
    });

    it('журнал другой сделки не годится', () => {
        const store = makeStore();
        const otherDeal = store.dispatch(adoptJournalInvoiceOwner([officeInvoice()], { domain: DOMAIN, dealId: DEAL_ID + 1 }));
        const foreignItems = store.dispatch(
            adoptJournalInvoiceOwner([officeInvoice({ dealId: DEAL_ID + 1 })], { domain: DOMAIN, dealId: DEAL_ID }),
        );
        expect([otherDeal, foreignItems]).toEqual([false, false]);
        expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();
    });
});

describe('persistDealProvider с догадкой, пока журнал отвечает', () => {
    /** Догадка {номер, поставщик} записана в стор; запись слепка читается, пока не ответим. */
    const guessWhileReading = <T>(guess: InvoiceNumberOwner) => {
        const record = deferred<T>();
        mocks.readOwnDealSnapshot.mockImplementationOnce(() => record.promise);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...guess, isGuess: true }));
        const persisted = store.dispatch(persistDealProvider());
        return { store, record, persisted };
    };

    it('записи нет: прежняя догадка не затирает в браузере пару, которую журнал подтвердил за время чтения', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        const { store, record, persisted } = guessWhileReading<null>(SNAPSHOT_PAIR);

        await store.dispatch(resolveInvoiceOwnerByJournal());
        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)).toEqual([JOURNAL_PAIR]);

        record.resolve(null);
        await persisted;
        await vi.waitFor(() => expect(mocks.readOwnDealSnapshot).toHaveBeenCalledTimes(2));

        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)).toEqual([JOURNAL_PAIR]);
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
    });

    it('записи нет и догадку никто не трогал: она уходит в браузер, как раньше', async () => {
        const { record, persisted } = guessWhileReading<null>(SNAPSHOT_PAIR);
        record.resolve(null);
        await persisted;
        expect(readStoredInvoiceOwners(DOMAIN, DEAL_ID)).toEqual([SNAPSHOT_PAIR]);
    });

    it('запись помнит другого, а журнал за время чтения подтвердил догадку — догадка не уступает записи', async () => {
        mocks.list.mockResolvedValue([officeInvoice()]);
        // догадка «2», запись — «1» (RECORD), журнал — «2»
        const { store, record, persisted } = guessWhileReading<typeof RECORD>(JOURNAL_PAIR);

        await store.dispatch(resolveInvoiceOwnerByJournal());
        record.resolve(RECORD);
        await persisted;
        // вторая запись — от подтверждения журналом
        await vi.waitFor(() => expect(mocks.readOwnDealSnapshot).toHaveBeenCalledTimes(2));

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(selectDealInvoiceNumberOwner(store.getState())).toBe('2');
    });

    it('номер уже отмечен журналом, а догадка с ним появилась позже — запись её не перебивает', async () => {
        mocks.readOwnDealSnapshot.mockResolvedValue(RECORD);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceOwnerJournalConfirmed({ dealId: DEAL_ID, number: NUMBER }));
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...JOURNAL_PAIR, isGuess: true }));

        await store.dispatch(persistDealProvider());

        // без отметки журнала догадка уступила бы записи («1»)
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(JOURNAL_PAIR);
        expect(mocks.amendOwnDealSnapshot).not.toHaveBeenCalled();
    });

    it('без отметки журнала догадка уступает записи (так было и раньше)', async () => {
        mocks.readOwnDealSnapshot.mockResolvedValue(RECORD);
        const store = makeStore();
        store.dispatch(snapshotActions.invoiceNumberClaimed({ ...JOURNAL_PAIR, isGuess: true }));

        await store.dispatch(persistDealProvider());
        await vi.waitFor(() => expect(mocks.readOwnDealSnapshot).toHaveBeenCalledTimes(2));

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual(SNAPSHOT_PAIR);
    });
});
