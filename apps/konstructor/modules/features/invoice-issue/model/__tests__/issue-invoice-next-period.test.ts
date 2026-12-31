import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { APP_DEP, appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { recordOf, variantItems } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { Portal } from '@/modules/entities/portal';
import { documentProviderReducer } from '@/modules/entities/provider/model/DocumentProviderSlice';
import { serviceOfferActions, serviceOfferReducer, setServicePeriod } from '@/modules/entities/service-offer';
import { snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { initialSetsChoice } from '../../lib/invoice-sets-choice.util';
import { issueInvoice, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * Счёт в сделке отдела сервиса. Счёт следующего периода: номер и срок ложатся в
 * элемент смарта, номер действующего договора в сделке остаётся, варианты
 * действующего комплекта к счёту не привязываются. Период могли переключить,
 * пока сервер отвечал: номер и срок уходят в тот, для которого счёт выдан.
 */
const mocks = vi.hoisted(() => ({
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    updateItem: vi.fn<(ref: unknown, data: Record<string, unknown>) => Promise<void>>(),
    saveDealIfChanged: vi.fn<() => void>(),
    ensureNextPeriodSaved: vi.fn<() => Promise<string | null>>(),
}));

vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: mocks.generateDealInvoice,
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
vi.mock('@/modules/entities/service-offer/lib/service/service-offer-item.service', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/service-offer/lib/service/service-offer-item.service')>()),
    updateServiceOfferItem: mocks.updateItem,
}));
// блокеры счёта проверяются своими тестами
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
}));
vi.mock('@/modules/features/deal-send', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/features/deal-send')>()),
    saveDealIfChanged: () => () => mocks.saveDealIfChanged(),
    ensureNextPeriodSaved: () => () => mocks.ensureNextPeriodSaved(),
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => async () => true,
}));

const SMART_ID = 77;
const OPEN_VARIANT_ID = 102;
const DATE = '2027-01-15';
const NUMBER_KEY = 'UF_CRM_INVOICE_NUMBER';
const DATE_KEY = 'UF_CRM_FIRST_PAY_DATE';
const field = (code: string, type: string, bitrixId: string, bitrixCamelId: string) => ({
    id: 0,
    code,
    type,
    name: code,
    title: code,
    bitrixId,
    bitrixCamelId,
    items: [],
    bitrixfielditems: [],
});
const SMART_FIELDS = [
    field('invoice_number', 'string', '11_INVOICE_NUMBER', 'ufCrm11InvoiceNumber'),
    field('first_pay_date', 'date', '11_FIRST_PAY_DATE', 'ufCrm11FirstPayDate'),
];
const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const DEAL = {
    ID: 129487,
    TITLE: 'Сделка',
    ASSIGNED_BY_ID: '5',
    [NUMBER_KEY]: '15',
    [DATE_KEY]: '2026-01-20',
} as unknown as IBXDeal;
/** Номер назначил сервер и записал его в сделку: о следующем периоде он узнаёт только из запроса. */
const RESPONSE = { invoiceNumber: '101', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;

const makeStore = (mode: 'deal' | 'smart') => {
    const base = rootStateWithVariantsAndTemplate([recordOf(1, OPEN_VARIANT_ID, 'buh')], variantItems, undefined, {
        openVariantSmartId: OPEN_VARIANT_ID,
    });
    const portal = {
        ...base.portal.current,
        bitrixDeal: {
            bitrixfields: [
                field('invoice_number', 'string', 'INVOICE_NUMBER', ''),
                field('first_pay_date', 'date', 'FIRST_PAY_DATE', ''),
            ],
        },
        smarts: [
            { type: 'service_offer', group: 'sales', entityTypeId: 1042, bitrixfields: SMART_FIELDS },
            { type: 'complect_variant', group: 'sales', entityTypeId: 1050, bitrixfields: [] },
        ],
    } as unknown as Portal;
    const state: RootState = { ...base, portal: { ...base.portal, current: portal } };
    const store = configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            snapshot: snapshotReducer(current.snapshot, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
            serviceOffer: serviceOfferReducer(current.serviceOffer, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
    const { app } = base;
    store.dispatch(
        appActions.setAppData({ domain: app.domain, user, deal: DEAL, company: app.bitrix.company, dealId: app.dealId }),
    );
    store.dispatch(appActions.setDepartment(APP_DEP.SERVICE));
    if (mode === 'smart') store.dispatch(openNext());
    return store;
};
type Store = ReturnType<typeof makeStore>;

const openNext = (smartId: number | null = SMART_ID) =>
    serviceOfferActions.periodOpened({
        mode: 'smart',
        hasSnapshot: smartId !== null,
        smartId,
        fields: SMART_FIELDS as never,
        values: { UF_CRM_11_INVOICE_NUMBER: '99' },
    });
const openCurrent = () => serviceOfferActions.periodOpened({ mode: 'deal', hasSnapshot: true });

const onBuildCommitted = vi.fn();
const issue = async (store: Store, targetVariantSmartId: IssueInvoiceParams['targetVariantSmartId'] = null) => {
    const outcome = await store.dispatch(
        issueInvoice({
            plan: 'current',
            targetVariantSmartId,
            choice: initialSetsChoice(),
            format: 'pdf',
            withStamps: true,
            invoiceNumber: '',
            invoiceDate: DATE,
            cancelInvoiceIds: [],
            retry: null,
            makeOperationId: () => 'op-1',
            onBuildCommitted,
        }),
    );
    if (outcome.ok) await outcome.isNumberSaved;
    await new Promise(resolve => setTimeout(resolve, 0));
    return outcome;
};
const dealOf = (store: Store) => store.getState().app.bitrix.deal as unknown as Record<string, unknown>;
/** Всё, что ушло в элемент смарта. */
const sentToSmart = () => Object.assign({}, ...mocks.updateItem.mock.calls.map(([, data]) => data)) as object;

beforeEach(() => {
    vi.resetAllMocks();
    mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
    mocks.ensureNextPeriodSaved.mockResolvedValue(null);
});

describe('счёт следующего периода отдела сервиса', () => {
    it('номер сервера и срок — в элемент смарта, номер и срок действующего договора прежние', async () => {
        const store = makeStore('smart');

        expect((await issue(store)).ok).toBe(true);

        const request = mocks.generateDealInvoice.mock.calls[0]?.[0];
        expect(request).toMatchObject({ isNextPeriod: true });
        expect(request?.variantSmartId ?? null).toBeNull();
        expect(sentToSmart()).toEqual({
            ufCrm11InvoiceNumber: '101',
            ufCrm11FirstPayDate: `${DATE}T00:00:00`,
        });
        expect(mocks.updateDeal).not.toHaveBeenCalled();
        expect(dealOf(store)).toMatchObject({ [NUMBER_KEY]: '15', [DATE_KEY]: '2026-01-20' });
        expect(store.getState().offerDocument.lastIssuedInvoiceNumber).toBe('101');
        expect(mocks.saveDealIfChanged).toHaveBeenCalledTimes(1);
    });

    it('пока счёт выставляется, период не переключается; отказ сервера его отпускает', async () => {
        const store = makeStore('smart');
        mocks.generateDealInvoice.mockImplementation(async () => {
            await store.dispatch(setServicePeriod('deal'));
            throw new Error('нет связи');
        });

        expect((await issue(store)).ok).toBe(false);

        expect(store.getState().serviceOffer.mode).toBe('smart');
        expect(store.getState().serviceOffer.error).toContain('Счёт ещё выставляется');
        expect(store.getState().app.issuingInvoices).toBe(0);
    });

    it('период сохранён этой же отправкой: правки формы уже в нём, уход их не откатывает', async () => {
        const store = makeStore('deal');
        store.dispatch(openNext(null));
        mocks.ensureNextPeriodSaved.mockImplementation(async () => {
            store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
            return null;
        });
        mocks.generateDealInvoice.mockRejectedValue(new Error('нет связи'));

        expect((await issue(store)).ok).toBe(false);
        expect(onBuildCommitted).toHaveBeenCalledTimes(1);

        // период уже был: правки формы остаются правками
        onBuildCommitted.mockClear();
        await issue(store);
        expect(onBuildCommitted).not.toHaveBeenCalled();
    });

    it('пока сервер отвечал, вернулись в текущий период: номер и срок всё равно в смарте', async () => {
        const store = makeStore('smart');
        mocks.generateDealInvoice.mockImplementation(async () => {
            store.dispatch(openCurrent());
            return RESPONSE;
        });

        expect((await issue(store)).ok).toBe(true);

        expect(sentToSmart()).toEqual({
            ufCrm11InvoiceNumber: '101',
            ufCrm11FirstPayDate: `${DATE}T00:00:00`,
        });
        expect(mocks.updateDeal).not.toHaveBeenCalled();
        expect(dealOf(store)).toMatchObject({ [NUMBER_KEY]: '15', [DATE_KEY]: '2026-01-20' });
        // экран текущего периода номера чужого счёта не видит, его сборка сама не сохраняется
        expect(store.getState().offerDocument.lastIssuedInvoiceNumber).not.toBe('101');
        expect(mocks.saveDealIfChanged).not.toHaveBeenCalled();
    });
});

describe('счёт действующего договора', () => {
    it('пока сервер отвечал, открыли следующий период: номер и срок в сделке, смарт не меняется', async () => {
        const store = makeStore('deal');
        mocks.generateDealInvoice.mockImplementation(async () => {
            store.dispatch(openNext());
            return RESPONSE;
        });

        expect((await issue(store)).ok).toBe(true);

        // номер сервер записал сам, приложению остаётся срок
        expect(mocks.updateDeal.mock.calls.map(([, key, value]) => [key, value])).toEqual([[DATE_KEY, DATE]]);
        expect(dealOf(store)).toMatchObject({ [NUMBER_KEY]: '101', [DATE_KEY]: DATE });
        expect(mocks.updateItem).not.toHaveBeenCalled();
        expect(store.getState().serviceOffer.values).toEqual({ UF_CRM_11_INVOICE_NUMBER: '99' });
    });

    it('период открыт один и тот же: номер и срок в сделке, вариант действующего комплекта у счёта остаётся', async () => {
        const store = makeStore('deal');

        expect((await issue(store, OPEN_VARIANT_ID)).ok).toBe(true);

        expect(mocks.generateDealInvoice.mock.calls[0]?.[0]).toMatchObject({ variantSmartId: OPEN_VARIANT_ID });
        expect(dealOf(store)).toMatchObject({ [NUMBER_KEY]: '101', [DATE_KEY]: DATE });
        expect(mocks.updateItem).not.toHaveBeenCalled();
    });
});
