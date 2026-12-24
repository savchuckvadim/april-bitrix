import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { portalReducer, setPortal } from '../../../portal/model/PortalSlice';
import type { Portal } from '../../../portal';
import { documentProvidertAC, documentProviderReducer } from '../../../provider/model/DocumentProviderSlice';
import type { Provider } from '../../../provider';
import { snapshotActions, snapshotReducer } from '../../../snapshot/model/SnapshotSlice';
import {
    selectDealInvoiceNumber,
    selectDealInvoiceNumberForProvider,
    selectDealInvoiceOwnerPair,
} from '../../lib/select-invoice';
import { adoptIssuedInvoiceNumber, applyRenumberedInvoice, saveOfferInvoiceField } from '../InvoiceNumberThunk';
import { offerDocumentReducer } from '../OfferDocumentSlice';
import { selectOfferInvoiceSaveError } from '../selectors';

/** Номер выданного счёта: виден в сделке без перезагрузки и принадлежит своему поставщику. */

const dealApi = vi.hoisted(() => ({ updateDeal: vi.fn() }));
vi.mock('../../../deal/lib/service/deal-update.service', () => dealApi);

const DEAL_ID = 7;
const NUMBER_KEY = 'UF_CRM_INV_NUMBER';
const provider = (id: string): Provider => ({ id, rqId: id, name: `П${id}`, domain: 'd', withTax: false }) as Provider;

const portalWith = (withField: boolean): Portal =>
    ({
        company: { bitrixfields: [] },
        bitrixDeal: {
            bitrixfields: withField ? [{ code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] }] : [],
        },
    }) as unknown as Portal;

const makeStore = ({ dealNumber = '', withField = true } = {}): AppStore => {
    const store = configureStore({
        reducer: {
            app: appReducer,
            offerDocument: offerDocumentReducer,
            documentProvider: documentProviderReducer,
            portal: portalReducer,
            snapshot: snapshotReducer,
        },
    });
    store.dispatch(
        appActions.setAppData({
            domain: 'd',
            dealId: DEAL_ID,
            user: {},
            deal: { ID: String(DEAL_ID), [NUMBER_KEY]: dealNumber },
            company: null,
        } as unknown as InitApp),
    );
    store.dispatch(setPortal(portalWith(withField)));
    store.dispatch(documentProvidertAC.setFetched({ providers: [provider('1'), provider('2')], currentId: '1' }));
    return store as unknown as AppStore;
};

beforeEach(() => {
    dealApi.updateDeal.mockReset();
    dealApi.updateDeal.mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('adoptIssuedInvoiceNumber', () => {
    it('номер записал сервер: сделка в сторе обновлена, второй записи в Битрикс нет', async () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        await store.dispatch(adoptIssuedInvoiceNumber({ number: 'Г1-16', providerId: '1', isWrittenByServer: true }));

        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(selectDealInvoiceNumber(store.getState())).toBe('Г1-16');
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-16', providerId: '1' });
    });

    it('номер ввёл менеджер: сервер его в сделку не пишет, пишем отсюда', async () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        await store.dispatch(adoptIssuedInvoiceNumber({ number: '77', providerId: '1', isWrittenByServer: false }));

        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, NUMBER_KEY, '77');
        expect(selectDealInvoiceNumber(store.getState())).toBe('77');
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: '77', providerId: '1' });
    });

    it('счёт выдан под номером сделки: запросов нет, поставщик номера отмечен', async () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        await store.dispatch(adoptIssuedInvoiceNumber({ number: 'Г1-15', providerId: '1', isWrittenByServer: false }));

        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: '1' });
    });

    it('запись введённого номера упала: пара прежнего номера сделки остаётся', async () => {
        dealApi.updateDeal.mockRejectedValue(new Error('сеть'));
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(snapshotActions.invoiceNumberOwned({ number: 'Г1-15', providerId: '2' }));
        const isSaved = await store.dispatch(
            adoptIssuedInvoiceNumber({ number: '77', providerId: '1', isWrittenByServer: false }),
        );

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: '2' });
        expect(selectDealInvoiceNumberForProvider(store.getState())).toBe('');
        // о сбое знают и тот, кто выдал счёт, и окно счёта на экране КП
        expect(isSaved).toBe(false);
        expect(selectOfferInvoiceSaveError(store.getState())).toContain('не записался в сделку');

        // следующий счёт до сделки дошёл: подсказка о прежнем больше не нужна
        await store.dispatch(adoptIssuedInvoiceNumber({ number: 'Г1-16', providerId: '1', isWrittenByServer: true }));
        expect(selectOfferInvoiceSaveError(store.getState())).toBeNull();
    });

    it('поля номера на портале нет: пара всё равно запоминается', async () => {
        const store = makeStore({ withField: false });
        await store.dispatch(adoptIssuedInvoiceNumber({ number: 'Г1-16', providerId: '1', isWrittenByServer: true }));

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-16', providerId: '1' });
    });

    it('номер ввели сами, а поля на портале нет: сбоем это не считается', async () => {
        const store = makeStore({ withField: false });
        const isSaved = await store.dispatch(
            adoptIssuedInvoiceNumber({ number: '77', providerId: '1', isWrittenByServer: false }),
        );

        expect(isSaved).toBe(true);
        expect(selectOfferInvoiceSaveError(store.getState())).toBeNull();
    });
});

describe('applyRenumberedInvoice', () => {
    it('поставщика сменили, пока КП собиралось: номер остаётся за поставщиком запроса', async () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(documentProvidertAC.setCurrent('2'));
        store.dispatch(applyRenumberedInvoice('Г1-16', '1'));
        await vi.waitFor(() => expect(selectDealInvoiceNumber(store.getState())).toBe('Г1-16'));

        const state = store.getState();
        expect(state.offerDocument.invoiceNumberProviderId).toBe('1');
        expect(selectDealInvoiceNumberForProvider(state)).toBe('');
    });

    it('сервер мог не записать номер в сделку: пишем отсюда', async () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(applyRenumberedInvoice('Г1-16', '1'));

        await vi.waitFor(() =>
            expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-16', providerId: '1' }),
        );
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, NUMBER_KEY, 'Г1-16');
    });

    it('запись не прошла: в сделке прежний номер, и он остаётся за своим поставщиком', async () => {
        dealApi.updateDeal.mockRejectedValue(new Error('сеть'));
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(snapshotActions.invoiceNumberOwned({ number: 'Г1-15', providerId: '1' }));
        store.dispatch(applyRenumberedInvoice('Г1-16', '1'));
        await vi.waitFor(() => expect(dealApi.updateDeal).toHaveBeenCalled());
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: '1' });
        store.dispatch(documentProvidertAC.setCurrent('2'));
        expect(selectDealInvoiceNumberForProvider(store.getState())).toBe('');
    });

    it('запись не прошла: выход из поля номера на экране КП пишет его снова, записанный — нет', async () => {
        dealApi.updateDeal.mockRejectedValueOnce(new Error('сеть'));
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(applyRenumberedInvoice('Г1-16', '1'));
        await vi.waitFor(() => expect(selectOfferInvoiceSaveError(store.getState())).toEqual(expect.any(String)));

        await store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        expect(selectDealInvoiceNumber(store.getState())).toBe('Г1-16');
        expect(selectOfferInvoiceSaveError(store.getState())).toBeNull();

        await store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        expect(dealApi.updateDeal).toHaveBeenCalledTimes(2);
    });
});

describe('пара «номер — поставщик» для слепка', () => {
    it('владелец известен только по поставщику прежнего слепка: пара записывается явно', () => {
        const store = makeStore({ dealNumber: 'Г1-15' });
        store.dispatch(snapshotActions.providerRestored({ id: '1', name: 'П1' }));
        store.dispatch(documentProvidertAC.setCurrent('2'));

        // новый слепок уйдёт с поставщиком 2: без пары номер достался бы ему
        expect(selectDealInvoiceOwnerPair(store.getState())).toEqual({ number: 'Г1-15', providerId: '1' });
    });

    it('чей номер, неизвестно: пары нет', () => {
        expect(selectDealInvoiceOwnerPair(makeStore({ dealNumber: 'Г1-15' }).getState())).toBeNull();
    });
});
