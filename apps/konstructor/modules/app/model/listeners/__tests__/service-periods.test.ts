import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { catalogReducer } from '@/modules/entities/catalog';
import { complectVariantActions, complectVariantReducer } from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import {
    CONTRACT_DEAL_FIELDS,
    contractDocumentActions,
    contractDocumentReducer,
    initDealDocumentFields,
    saveContractDealField,
} from '@/modules/entities/contract-document';
import { rootStateWith } from '@/modules/entities/document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '@/modules/entities/document-payload/lib/__fixtures__/two-garant-set';
import { offerDocumentReducer, selectDealInvoiceNumber } from '@/modules/entities/offer-document';
import { offerPdfReducer } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { portalReducer, type Portal } from '@/modules/entities/portal';
import { documentProviderReducer, setCurrentProvider, type Provider } from '@/modules/entities/provider';
import { rowSetActions, rowSetReducer } from '@/modules/entities/row-set';
import {
    selectIsRunningComplect,
    serviceOfferActions,
    serviceOfferReducer,
    setServicePeriod,
} from '@/modules/entities/service-offer';
import { ServiceOfferItemMissingError } from '@/modules/entities/service-offer/lib/service/service-offer-item.service';
import { parseSnapshotV2, restoreSnapshot, saveSnapshot, serializeV2, snapshotReducer } from '@/modules/entities/snapshot';
import type { SnapshotUpsertDto } from '@/modules/entities/snapshot/model/dto';
import type { SnapshotDocumentDrafts } from '@/modules/entities/snapshot/model/types';
import { supplyFormItems } from '@/modules/entities/supply-report-document/lib/__fixtures__/supply-deal-fields';
import { pickSupplyFile } from '@/modules/entities/supply-report-document/model/SupplyFileThunk';
import { saveSupplyField, setSupplyValue } from '@/modules/entities/supply-report-document/model/SupplyFieldThunk';
import { fetchSupplyForm } from '@/modules/entities/supply-report-document/model/SupplyReportThunk';
import { supplyReportReducer } from '@/modules/entities/supply-report-document/model/SupplyReportSlice';
import { dealSendActions, dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import { saveDealInBackground, sendDeal } from '@/modules/features/deal-send/model/deal-send-thunk';
import { setupSupplyReportListeners } from '../supply-report.listener';

/**
 * Сделка отдела сервиса живёт в двух периодах: действующий комплект в самой
 * сделке, предложение на следующий период в элементе смарта. У каждого поля
 * документов два значения, и правка одного другое не меняет. Битрикс (сделка и
 * элемент смарта) и слепки бэка заменены памятью: проверяется, что в ней лежит.
 */

const DEAL_ID = 226943;
const SMART_ID = 77;
const SMART_TYPE_ID = 1042;
const DOMAIN = 'gsr.bitrix24.ru';

const mocks = vi.hoisted(() => ({
    updateDeal: vi.fn(),
    readDeal: vi.fn(),
    writeDealFile: vi.fn(),
    removeDealFile: vi.fn(),
    readItem: vi.fn(),
    updateItem: vi.fn(),
    find: vi.fn(),
    list: vi.fn(),
    upsert: vi.fn(),
    form: vi.fn(),
}));

vi.mock('@workspace/nest-konstructor-api', async importOriginal => {
    const original = await importOriginal<typeof import('@workspace/nest-konstructor-api')>();
    return {
        ...original,
        customAxios: (config: { method: string; params?: unknown; data?: unknown }) =>
            config.method === 'POST' ? mocks.upsert(config.data) : mocks.find(config.params),
        getKonstructorDeal: () => ({
            ...original.getKonstructorDeal(),
            innerDealFind: mocks.find,
            innerDealList: mocks.list,
        }),
    };
});
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
vi.mock('@/modules/entities/deal/lib/service/deal-read.service', () => ({ readDeal: mocks.readDeal }));
vi.mock('@/modules/entities/deal/lib/service/deal-file.service', () => ({
    writeDealFile: mocks.writeDealFile,
    removeDealFile: mocks.removeDealFile,
}));
vi.mock('@/modules/entities/service-offer/lib/service/service-offer-item.service', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/service-offer/lib/service/service-offer-item.service')>()),
    readServiceOfferItem: mocks.readItem,
    updateServiceOfferItem: mocks.updateItem,
}));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readChoice = async () => null;
        writeChoice = async () => undefined;
    },
}));
vi.mock('@/modules/entities/supply-report-document/lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        form = mocks.form;
    },
}));
vi.mock('@/modules/entities/supply-report-document/lib/supply-contacts.util', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/supply-report-document/lib/supply-contacts.util')>()),
    fileToBase64: async (file: File) => `base64:${file.name}`,
}));
// паузы между повторами чтения здесь не проверяются
vi.mock('@/modules/shared/lib/with-attempts.util', () => ({ withAttempts: <T>(run: () => Promise<T>) => run() }));

/** Поля документов: код, тип, ключ в сделке и ключ элемента смарта. */
const FIELDS: ReadonlyArray<[code: string, type: string, dealKey: string, smartKey: string]> = [
    ['contract_start', 'datetime', 'CONTRACT_START', 'ufCrm11ContractStart'],
    ['contract_end', 'datetime', 'CONTRACT_END', 'ufCrm11ContractEnd'],
    ['invoice_number', 'string', 'INVOICE_NUMBER', 'ufCrm11InvoiceNumber'],
    ['document_provider', 'string', 'DOCUMENT_PROVIDER', 'ufCrm11DocumentProvider'],
    ['sale_date', 'datetime', 'SALE_DATE', 'ufCrm11SaleDate'],
    ['current_contract', 'file', 'CURRENT_CONTRACT', 'ufCrm11CurrentContract'],
];
const portalField = (code: string, type: string, bitrixId: string, bitrixCamelId: string) => ({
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
/** Даты «Договор от» у смарта на портале нет: как на gsr. */
const DEAL_ONLY = portalField('contract_create_date', 'datetime', 'CONTRACT_CREATE_DATE', '');
const PORTAL = {
    bitrixDeal: { bitrixfields: [...FIELDS.map(([code, type, key]) => portalField(code, type, key, '')), DEAL_ONLY] },
    company: { bitrixfields: [] },
    smarts: [
        {
            type: 'service_offer',
            group: 'sales',
            entityTypeId: SMART_TYPE_ID,
            bitrixfields: FIELDS.map(([code, type, key, camel]) => portalField(code, type, `11_${key}`, camel)),
        },
    ],
    rpas: [],
} as unknown as Portal;

const GENERAL = syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]);
const OTHER_GENERAL = syncedGeneral([garantRowOf('general_main', 'main', 'ur', compositionOf('ur'))]);
const BASE = rootStateWith(GENERAL);
const A = { ...BASE.documentProvider.current, id: '1', name: 'Гарант-Сервис' } as Provider;
const B = { ...BASE.documentProvider.current, id: '2', name: 'Гарант-Юг' } as Provider;

/** Что лежит в Битриксе: поля сделки и элемента смарта. */
let deal: Record<string, unknown>;
let item: Record<string, unknown>;
/** Слепки бэка: ключ — номер элемента смарта, у записи самой сделки пусто. */
let rows: Map<string, Partial<SnapshotUpsertDto>>;

const keyOf = (smartId?: number | null) => String(smartId ?? '');
const putRow = (smartId: number | null, documents: SnapshotDocumentDrafts = {}) => {
    const snapshot = serializeV2({
        state: {
            regionCode: 'stv',
            contractCode: null,
            supplyCode: null,
            general: GENERAL,
            alternative: [],
            templateId: null,
            rqId: null,
            pdf: null,
            withTax: false,
            documents,
        },
        dealId: DEAL_ID,
        domain: DOMAIN,
        userId: 5,
        serviceSmartId: smartId,
        savedAt: '2026-12-31T00:00:00.000Z',
    });
    rows.set(keyOf(smartId), {
        domain: DOMAIN,
        dealId: DEAL_ID,
        userId: 5,
        serviceSmartId: smartId,
        rows: JSON.stringify(snapshot),
    });
};
const documentsOf = (smartId: number | null) => parseSnapshotV2(rows.get(keyOf(smartId))?.rows)?.documents;
/** Комплект главной строки на экране. */
const complectOf = (store: AppStore) => store.getState().rowSet.general.rows[0]?.refs.complectCode;

/** Конструктор открыт на сделке сервиса: портал, поставщики и список слепков загружены, открыт текущий период. */
const open = () => {
    const listenerMiddleware = createListenerMiddleware();
    const listed = [...rows.values()].map(row => row.serviceSmartId ?? null);
    const smartId = listed.find(Boolean) ?? null;
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            portal: portalReducer,
            documentProvider: documentProviderReducer,
            snapshot: snapshotReducer,
            catalog: catalogReducer,
            rowSet: rowSetReducer,
            offerDocument: offerDocumentReducer,
            offerPdf: offerPdfReducer,
            contractDocument: contractDocumentReducer,
            supplyReport: supplyReportReducer,
            serviceOffer: serviceOfferReducer,
            complectVariant: complectVariantReducer,
            dealSend: dealSendReducer,
        }),
        preloadedState: {
            app: {
                ...BASE.app,
                domain: DOMAIN,
                dealId: DEAL_ID,
                department: APP_DEP.SERVICE,
                bitrix: { ...BASE.app.bitrix, deal: { ID: DEAL_ID, ...deal } as never },
            },
            portal: { ...BASE.portal, current: PORTAL, status: 'succeeded' as const },
            documentProvider: { ...BASE.documentProvider, items: [A, B], current: A },
            snapshot: BASE.snapshot,
            catalog: BASE.catalog,
            rowSet: BASE.rowSet,
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(listenerMiddleware.middleware),
    }) as unknown as AppStore;
    setupSupplyReportListeners(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(
        serviceOfferActions.loaded({
            smartId,
            hasDealSnapshot: listed.includes(null),
            hasSmartSnapshot: smartId !== null,
        }),
    );
    return store;
};

const openContract = (store: AppStore) => {
    store.dispatch(initDealDocumentFields(CONTRACT_DEAL_FIELDS));
    return store.getState().contractDocument.dealFields;
};
/** Менеджер ввёл значение и ушёл с поля. */
const typeContract = async (store: AppStore, code: string, value: string) => {
    store.dispatch(contractDocumentActions.setDealField({ code, value }));
    await store.dispatch(saveContractDealField(code));
};
const openSupply = async (store: AppStore) => {
    mocks.form.mockResolvedValue({ supply: supplyFormItems() });
    await store.dispatch(fetchSupplyForm());
};
const supplyValue = (store: AppStore, code: string) =>
    store.getState().supplyReport.items.find(entry => entry.code === code)?.value;
const settle = async () => {
    for (let step = 0; step < 10; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};
const goTo = async (store: AppStore, mode: 'deal' | 'smart') => {
    await store.dispatch(setServicePeriod(mode));
    await settle();
    expect(store.getState().serviceOffer).toMatchObject({ mode, error: null, switching: false });
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    deal = {
        UF_CRM_CONTRACT_START: '2026-01-01T03:00:00+03:00',
        UF_CRM_CONTRACT_CREATE_DATE: '2025-12-15T03:00:00+03:00',
        UF_CRM_INVOICE_NUMBER: '15',
        UF_CRM_DOCUMENT_PROVIDER: A.name,
        UF_CRM_SALE_DATE: '2025-12-10T03:00:00+03:00',
        UF_CRM_CURRENT_CONTRACT: { id: 501, showUrl: '/show', downloadUrl: '/download' },
    };
    item = {
        id: SMART_ID,
        ufCrm11ContractStart: '2027-01-01T03:00:00+03:00',
        ufCrm11InvoiceNumber: '99',
        ufCrm11DocumentProvider: B.name,
        ufCrm11SaleDate: null,
        ufCrm11CurrentContract: null,
    };
    rows = new Map();
    putRow(null, { supplyReport: { invoice_number: '№ 15 от 15.12.2025' } });
    putRow(SMART_ID, { supplyReport: { invoice_number: '№ 99 от 30.12.2026' } });

    mocks.updateDeal.mockImplementation(async (_dealId: number, key: string, value: unknown) => {
        deal[key] = value;
    });
    mocks.readDeal.mockImplementation(async () => ({ ID: DEAL_ID, ...deal }));
    mocks.readItem.mockImplementation(async () => ({ ...item }));
    mocks.updateItem.mockImplementation(async (_ref: unknown, data: Record<string, unknown>) => {
        // файл Битрикс складывает к себе и дальше отдаёт его номером и адресами
        for (const [key, value] of Object.entries(data)) {
            item[key] = Array.isArray(value) ? { id: 801, url: 'https://gsr/show', urlMachine: 'https://gsr/file' } : value;
        }
    });
    // записи самой сделки нет — бэк отдаёт другую запись этой сделки
    mocks.find.mockImplementation(async ({ serviceSmartId }: { serviceSmartId?: number }) => {
        const row = rows.get(keyOf(serviceSmartId)) ?? (serviceSmartId ? undefined : [...rows.values()][0]);
        return { found: Boolean(row), deal: row ?? null };
    });
    mocks.list.mockImplementation(async () => [...rows.values()]);
    mocks.upsert.mockImplementation(async (dto: Partial<SnapshotUpsertDto>) => {
        rows.set(keyOf(dto.serviceSmartId), dto);
    });
});

describe('два значения каждого поля: текущий период и следующий', () => {
    it('дата договора: правка на следующий период уходит в смарт, в сделке остаётся прежняя', async () => {
        const store = open();
        const dealBefore = { ...deal };
        expect(openContract(store).contract_start).toBe('2026-01-01');

        await goTo(store, 'smart');
        expect(openContract(store).contract_start).toBe('2027-01-01');
        await typeContract(store, 'contract_start', '2027-02-01');

        expect(mocks.updateItem).toHaveBeenCalledWith(
            expect.objectContaining({ entityTypeId: SMART_TYPE_ID, smartId: SMART_ID }),
            { ufCrm11ContractStart: '2027-02-01T00:00:00' },
        );
        expect(mocks.updateDeal).not.toHaveBeenCalled();
        expect(deal).toEqual(dealBefore);

        await goTo(store, 'deal');
        expect(openContract(store).contract_start).toBe('2026-01-01');
        await goTo(store, 'smart');
        expect(openContract(store).contract_start).toBe('2027-02-01');
    });

    it('правка текущего периода уходит в сделку, предложение на следующий не меняется', async () => {
        const store = open();
        openContract(store);
        await typeContract(store, 'contract_start', '2026-03-01');

        expect(deal.UF_CRM_CONTRACT_START).toBe('2026-03-01');
        expect(mocks.updateItem).not.toHaveBeenCalled();
        await goTo(store, 'smart');
        expect(openContract(store).contract_start).toBe('2027-01-01');
    });

    it('поля, которого у смарта на портале нет: живёт в слепке периода, сделка его не видит', async () => {
        const store = open();
        expect(openContract(store).contract_create_date).toBe('2025-12-15');
        await goTo(store, 'smart');
        expect(openContract(store).contract_create_date).toBe('');

        await typeContract(store, 'contract_create_date', '2026-12-30');

        expect(documentsOf(SMART_ID)).toMatchObject({ contractFields: { contract_create_date: '2026-12-30' } });
        expect(documentsOf(null)?.contractFields).toBeUndefined();
        expect(deal.UF_CRM_CONTRACT_CREATE_DATE).toBe('2025-12-15T03:00:00+03:00');
        // конструктор открыли заново: дата на месте, у текущего периода своя
        const reopened = open();
        await goTo(reopened, 'smart');
        expect(openContract(reopened).contract_create_date).toBe('2026-12-30');
        await goTo(reopened, 'deal');
        expect(openContract(reopened).contract_create_date).toBe('2025-12-15');
    });

    it('поле установили на смарт позже: значение из слепка видно и уходит в поле, стёртое не возвращается', async () => {
        putRow(SMART_ID, { contractFields: { contract_end: '2027-12-31' } });
        item.ufCrm11ContractEnd = null;
        const store = open();
        await goTo(store, 'smart');
        expect(openContract(store).contract_end).toBe('2027-12-31');

        await typeContract(store, 'contract_end', '2028-01-31');
        expect(item.ufCrm11ContractEnd).toBe('2028-01-31T00:00:00');
        expect(documentsOf(SMART_ID)?.contractFields).toBeUndefined();

        await typeContract(store, 'contract_end', '');
        const reopened = open();
        await goTo(reopened, 'smart');
        expect(openContract(reopened).contract_end).toBe('');
    });

    it('значение без поля на портале не записалось: тот же ввод отправляется ещё раз', async () => {
        const store = open();
        await goTo(store, 'smart');
        openContract(store);
        mocks.upsert.mockRejectedValueOnce(new Error('нет связи'));
        await typeContract(store, 'contract_create_date', '2026-12-30');
        expect(store.getState().contractDocument.saveError).toContain('нет связи');
        expect(documentsOf(SMART_ID)?.contractFields).toBeUndefined();

        await typeContract(store, 'contract_create_date', '2026-12-30');

        expect(store.getState().contractDocument.saveError).toBeNull();
        expect(documentsOf(SMART_ID)).toMatchObject({ contractFields: { contract_create_date: '2026-12-30' } });
    });

    it('номер счёта и поставщик у каждого периода свои', async () => {
        const store = open();
        expect(selectDealInvoiceNumber(store.getState())).toBe('15');

        await goTo(store, 'smart');
        expect(selectDealInvoiceNumber(store.getState())).toBe('99');
        expect(store.getState().documentProvider.current?.id).toBe(B.id);

        await store.dispatch(setCurrentProvider(A.id));
        expect(item.ufCrm11DocumentProvider).toBe(A.name);
        await store.dispatch(setCurrentProvider(B.id));
        expect(deal.UF_CRM_DOCUMENT_PROVIDER).toBe(A.name);

        await goTo(store, 'deal');
        expect(selectDealInvoiceNumber(store.getState())).toBe('15');
        expect(store.getState().documentProvider.current?.id).toBe(A.id);
    });

    it('блок «Поставка»: дата, номер и файл у следующего периода свои', async () => {
        const store = open();
        const dealBefore = { ...deal };
        await goTo(store, 'smart');
        await openSupply(store);
        expect(supplyValue(store, 'sale_date')).toBe('');
        expect(supplyValue(store, 'current_contract')).not.toMatchObject({ id: 501 });

        store.dispatch(setSupplyValue('sale_date', '2026-12-31'));
        await store.dispatch(saveSupplyField('sale_date'));
        await store.dispatch(pickSupplyFile('current_contract', { name: 'продление.docx' } as File));

        expect(item).toMatchObject({ ufCrm11SaleDate: '2026-12-31T00:00:00', ufCrm11CurrentContract: { id: 801 } });
        expect(deal).toEqual(dealBefore);
        expect(mocks.updateDeal).not.toHaveBeenCalled();
        expect(mocks.writeDealFile).not.toHaveBeenCalled();
        // имя файла и номера: каждому периоду его запись
        expect(documentsOf(SMART_ID)?.supplyReport).toEqual({
            invoice_number: '№ 99 от 30.12.2026',
            current_contract: { fileId: 801, name: 'продление.docx' },
        });
        expect(documentsOf(null)?.supplyReport).toEqual({ invoice_number: '№ 15 от 15.12.2025' });

        const reopened = open();
        await goTo(reopened, 'smart');
        await openSupply(reopened);
        expect(supplyValue(reopened, 'sale_date')).toBe('2026-12-31');
        expect(supplyValue(reopened, 'current_contract')).toMatchObject({ id: 801, name: 'продление.docx' });
    });
});

describe('элемента следующего периода ещё нет', () => {
    beforeEach(() => {
        rows.delete(keyOf(SMART_ID));
        item = { id: SMART_ID };
    });

    it('введённое ждёт элемент и уходит в него после создания; сделка и её слепок прежние', async () => {
        const store = open();
        const dealBefore = { ...deal };
        const dealRow = rows.get(keyOf(null));
        await goTo(store, 'smart');
        expect(openContract(store).contract_start).toBe('');
        await typeContract(store, 'contract_start', '2027-01-01');
        await openSupply(store);
        store.dispatch(setSupplyValue('sale_date', '2026-12-31'));
        await store.dispatch(saveSupplyField('sale_date'));
        await store.dispatch(pickSupplyFile('current_contract', { name: 'продление.docx' } as File));

        expect(store.getState().serviceOffer.smartId).toBeNull();
        expect(mocks.updateItem).not.toHaveBeenCalled();
        // слепок сделки держит действующий комплект: без элемента сборку писать некуда
        expect(await store.dispatch(saveSnapshot())).toBe(false);
        expect(rows.get(keyOf(null))).toBe(dealRow);

        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await settle();

        expect(item).toMatchObject({
            ufCrm11ContractStart: '2027-01-01T00:00:00',
            ufCrm11SaleDate: '2026-12-31T00:00:00',
            ufCrm11CurrentContract: { id: 801 },
        });
        expect(store.getState().serviceOffer.pending).toEqual({});
        expect(deal).toEqual(dealBefore);
        expect(mocks.updateDeal).not.toHaveBeenCalled();
        expect(mocks.writeDealFile).not.toHaveBeenCalled();
    });

    it('поля не дописались в созданный элемент: менеджер видит, что ввести заново', async () => {
        const store = open();
        await goTo(store, 'smart');
        openContract(store);
        await typeContract(store, 'contract_start', '2027-01-01');
        mocks.updateItem.mockRejectedValue(new Error('нет прав на элемент'));

        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await settle();

        expect(store.getState().serviceOffer.error).toContain('нет прав на элемент');
        expect(store.getState().serviceOffer).toMatchObject({ mode: 'smart', pending: {} });
    });

    it('ушли в текущий период и вернулись: сборка и введённое следующего на месте, у текущего своя', async () => {
        const store = open();
        await goTo(store, 'smart');
        openContract(store);
        await typeContract(store, 'contract_start', '2027-01-01');
        await typeContract(store, 'contract_create_date', '2026-12-30');
        await store.dispatch(setCurrentProvider(B.id));
        store.dispatch(rowSetActions.restore({ general: OTHER_GENERAL, alternative: [] }));

        await goTo(store, 'deal');
        expect(complectOf(store)).toBe('buh');
        expect(store.getState().documentProvider.current?.id).toBe(A.id);
        expect(openContract(store)).toMatchObject({ contract_start: '2026-01-01', contract_create_date: '2025-12-15' });

        await goTo(store, 'smart');
        expect(complectOf(store)).toBe('ur');
        expect(store.getState().documentProvider.current?.id).toBe(B.id);
        expect(openContract(store)).toMatchObject({ contract_start: '2027-01-01', contract_create_date: '2026-12-30' });

        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await settle();
        expect(item.ufCrm11ContractStart).toBe('2027-01-01T00:00:00');
        expect(deal.UF_CRM_DOCUMENT_PROVIDER).toBe(A.name);
    });

    it('⟳ в текущем периоде: начатый следующий остаётся со сборкой и введённым', async () => {
        const store = open();
        await goTo(store, 'smart');
        openContract(store);
        await typeContract(store, 'contract_start', '2027-01-01');
        store.dispatch(rowSetActions.restore({ general: OTHER_GENERAL, alternative: [] }));
        await goTo(store, 'deal');

        store.dispatch(serviceOfferActions.reloaded());
        store.dispatch(serviceOfferActions.loaded({ smartId: null, hasDealSnapshot: true, hasSmartSnapshot: false }));

        await goTo(store, 'smart');
        expect(complectOf(store)).toBe('ur');
        expect(openContract(store).contract_start).toBe('2027-01-01');
    });

    it('⟳ в текущем периоде, а следующий тем временем сохранили в другой вкладке: открывается её элемент', async () => {
        const store = open();
        await goTo(store, 'smart');
        openContract(store);
        await typeContract(store, 'contract_start', '2027-01-01');
        await goTo(store, 'deal');
        store.dispatch(serviceOfferActions.reloaded());
        store.dispatch(
            serviceOfferActions.loaded({ smartId: SMART_ID, hasDealSnapshot: true, hasSmartSnapshot: true }),
        );

        await goTo(store, 'smart');

        expect(store.getState().serviceOffer).toMatchObject({ smartId: SMART_ID, pending: {} });
    });

    it('период сохранили в другой вкладке: берётся её элемент, второй не заводится', async () => {
        const store = open();
        putRow(SMART_ID, { supplyReport: { invoice_number: '№ 100' } });
        item.ufCrm11ContractStart = '2027-05-01T03:00:00+03:00';

        await goTo(store, 'smart');

        expect(store.getState().serviceOffer.smartId).toBe(SMART_ID);
        expect(openContract(store).contract_start).toBe('2027-05-01');
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 100' });
    });
});

describe('записан только следующий период', () => {
    beforeEach(() => {
        rows.delete(keyOf(null));
        putRow(SMART_ID, {
            contractFields: { contract_create_date: '2026-12-30' },
            supplyReport: { invoice_number: '№ 99 от 30.12.2026' },
        });
    });

    it('вход: сборка на экране, черновики следующего периода в текущий не попадают, сохранение спросит', async () => {
        const store = open();
        store.dispatch(rowSetActions.restore({ general: OTHER_GENERAL, alternative: [] }));
        await store.dispatch(restoreSnapshot({ domain: DOMAIN, dealId: DEAL_ID }));

        expect(complectOf(store)).toBe('buh');
        expect(store.getState().supplyReport.draft).toEqual({});
        expect(store.getState().contractDocument.keptFields).toEqual({});
        expect(selectIsRunningComplect(store.getState())).toBe(true);
    });

    it('возврат в текущий период: запись следующего своей не считается', async () => {
        const store = open();
        await goTo(store, 'smart');
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 99 от 30.12.2026' });

        await goTo(store, 'deal');

        expect(store.getState().serviceOffer.hasDealSnapshot).toBe(false);
        expect(store.getState().supplyReport.draft).toEqual({});
        expect(openContract(store).contract_create_date).toBe('2025-12-15');
    });
});

describe('сохранение сделки, пока открывается период', () => {
    it.each<['deal' | 'smart', 'deal' | 'smart']>([
        ['deal', 'smart'],
        ['smart', 'deal'],
    ])('%s → %s: сохранять нечего, ни одна запись не меняется', async (from, to) => {
        const store = open();
        if (from === 'smart') await goTo(store, 'smart');
        const before = new Map(rows);
        let release: () => void = () => undefined;
        mocks.find.mockImplementationOnce(async ({ serviceSmartId }: { serviceSmartId?: number }) => {
            await new Promise<void>(resolve => (release = resolve));
            return { found: true, deal: rows.get(keyOf(serviceSmartId)) };
        });

        const switching = store.dispatch(setServicePeriod(to));
        await settle();
        expect(store.getState().serviceOffer.switching).toBe(true);
        store.dispatch(saveDealInBackground());
        expect(await store.dispatch(sendDeal())).toBe(false);
        release();
        await switching;

        expect(store.getState().serviceOffer).toMatchObject({ mode: to, switching: false, error: null });
        expect(store.getState().dealSend).toMatchObject({ status: 'idle', resaveQueued: false });
        expect(rows).toEqual(before);
    });
});

describe('период не открылся', () => {
    it.each<[string, () => void]>([
        ['элемент смарта не прочитался', () => mocks.readItem.mockRejectedValue(new Error('Битрикс не ответил'))],
        ['слепок периода не прочитался', () => mocks.find.mockRejectedValue(new Error('Битрикс не ответил'))],
    ])('%s: остаётся текущий период со всем введённым', async (_title, breakRead) => {
        const store = open();
        openContract(store);
        store.dispatch(contractDocumentActions.setDealField({ code: 'contract_end', value: '2026-12-31' }));
        const before = store.getState();
        breakRead();

        await store.dispatch(setServicePeriod('smart'));

        const after = store.getState();
        expect(after.serviceOffer).toMatchObject({ mode: 'deal', switching: false, error: 'Битрикс не ответил' });
        expect(after.contractDocument).toBe(before.contractDocument);
        expect(after.rowSet).toBe(before.rowSet);
        expect(after.documentProvider.current).toBe(before.documentProvider.current);
    });

    it('элемент удалили в Битриксе: сборка из слепка, поля пустые, сохранение заведёт новый', async () => {
        const store = open();
        mocks.readItem.mockRejectedValue(new ServiceOfferItemMissingError());

        await goTo(store, 'smart');

        expect(store.getState().serviceOffer.smartId).toBeNull();
        expect(openContract(store).contract_start).toBe('');
        expect(selectDealInvoiceNumber(store.getState())).toBe('');
        expect(store.getState().rowSet.general.rows).toHaveLength(1);
    });

    it.each<[string, (store: AppStore) => void, (store: AppStore) => void]>([
        [
            'Сделка ещё сохраняется',
            store => store.dispatch(dealSendActions.started({ requestKey: null })),
            store => store.dispatch(dealSendActions.failed('нет связи')),
        ],
        [
            'Счёт ещё выставляется',
            store => store.dispatch(appActions.invoiceIssueStarted()),
            store => store.dispatch(appActions.invoiceIssueEnded()),
        ],
        [
            'Договор ещё формируется',
            store => store.dispatch(contractDocumentActions.unitGenerateStarted({ key: '102' })),
            store => store.dispatch(contractDocumentActions.unitGenerateFailed({ key: '102', error: 'нет связи' })),
        ],
        [
            'Вариант ещё записывается',
            store => store.dispatch(complectVariantActions.busy(true)),
            store => store.dispatch(complectVariantActions.busy(false)),
        ],
        [
            'Варианты ещё загружаются',
            store => store.dispatch(complectVariantActions.loading()),
            store => store.dispatch(complectVariantActions.loaded({ records: [], composition: null })),
        ],
    ])('«%s»: итог ляжет в свой период, переключение просит подождать', async (reason, start, finish) => {
        const store = open();
        start(store);

        await store.dispatch(setServicePeriod('smart'));

        expect(store.getState().serviceOffer).toMatchObject({ mode: 'deal', switching: false });
        expect(store.getState().serviceOffer.error).toContain(reason);
        expect(mocks.readItem).not.toHaveBeenCalled();
        finish(store);
        await goTo(store, 'smart');
    });

    it('элемент смарта сотруднику закрыт: период открывается по слепку, введённое остаётся в нём', async () => {
        const store = open();
        mocks.readItem.mockRejectedValue(new Error('У Вас нет прав на просмотр этого элемента'));

        await store.dispatch(setServicePeriod('smart'));

        expect(store.getState().serviceOffer).toMatchObject({ mode: 'smart', smartId: SMART_ID, switching: false });
        expect(store.getState().serviceOffer.error).toContain('Нет прав на элемент следующего периода');
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 99 от 30.12.2026' });
        expect(openContract(store).contract_start).toBe('');
        await typeContract(store, 'contract_start', '2027-02-01');
        expect(store.getState().contractDocument.saveError).toBeNull();
        expect(documentsOf(SMART_ID)).toMatchObject({ contractFields: { contract_start: '2027-02-01' } });
        expect(mocks.updateItem).not.toHaveBeenCalled();
    });

    it('поле документа ещё пишется: период открывается после записи', async () => {
        const store = open();
        openContract(store);
        let release: () => void = () => undefined;
        mocks.updateDeal.mockImplementationOnce(() => new Promise<void>(resolve => (release = resolve)));
        const typing = typeContract(store, 'contract_start', '2026-03-01');

        const switching = store.dispatch(setServicePeriod('smart'));
        await settle();
        expect(store.getState().serviceOffer).toMatchObject({ mode: 'deal', switching: true });
        expect(mocks.readItem).not.toHaveBeenCalled();

        release();
        await Promise.all([typing, switching]);
        expect(store.getState().serviceOffer).toMatchObject({ mode: 'smart', switching: false, error: null });
    });

    it('пока период открывался, перешли в другую сделку: её экран не трогается', async () => {
        const store = open();
        let answer: (value: Record<string, unknown>) => void = () => undefined;
        mocks.readItem.mockReturnValue(new Promise(resolve => (answer = resolve)));
        const switching = store.dispatch(setServicePeriod('smart'));
        await settle();
        store.dispatch(appActions.setDealId(DEAL_ID + 1));
        store.dispatch(serviceOfferActions.reset());

        answer({ ...item });
        await switching;

        expect(store.getState().serviceOffer).toMatchObject({ mode: 'deal', smartId: null, values: {} });
    });
});
