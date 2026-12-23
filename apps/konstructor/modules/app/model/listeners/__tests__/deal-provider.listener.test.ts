import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';

const dealApi = vi.hoisted(() => ({ updateDeal: vi.fn() }));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => dealApi);

const settingsApi = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readProviderId = settingsApi.read;
        writeProviderId = settingsApi.write;
    },
}));

import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { catalogReducer } from '@/modules/entities/catalog';
import {
    contractDocumentActions,
    contractDocumentReducer,
} from '@/modules/entities/contract-document';
import { offerDocumentActions, offerDocumentReducer } from '@/modules/entities/offer-document';
import { initPortal, portalReducer, type Portal } from '@/modules/entities/portal';
import {
    DEAL_PROVIDER_SAVE_ERROR,
    documentProviderReducer,
    documentProvidertAC,
    setCurrentProvider,
    setDealProvider,
    type Provider,
} from '@/modules/entities/provider';
import { createSet, rowSetReducer } from '@/modules/entities/row-set';
import {
    restoreSnapshotRecord,
    serializeV2,
    snapshotReducer,
    type SnapshotProvider,
    type V1Record,
} from '@/modules/entities/snapshot';
import {
    supplyReportActions,
    supplyReportReducer,
} from '@/modules/entities/supply-report-document';
import { setupDealProviderListener, setupProviderChangeListener } from '../start-store-listeners';

/**
 * Поставщик сделки: выбор менеджера сразу уходит в поле сделки и держится в
 * сессии; при входе порядок «сделка → слепок → пользователь → первый»;
 * вариант и заготовка поставщика не меняют.
 */

const DEAL_ID = 37898;
const FIELD_KEY = 'UF_CRM_DOC_PROV';

const provider = (id: string, name: string): Provider =>
    ({ id, name, rqId: id, domain: 'gsirk.bitrix24.ru', withTax: false }) as Provider;

const SPECIALIST = provider('1', 'Гарант-Специалист');
const IRKUTSK = provider('2', 'Гарант-Сервис Иркутск');
const YUG = provider('3', 'Гарант-Юг');
const PROVIDERS = [SPECIALIST, IRKUTSK, YUG];

const PORTAL = {
    bitrixDeal: { bitrixfields: [{ code: 'document_provider', bitrixId: 'DOC_PROV', items: [] }] },
    company: { bitrixfields: [] },
} as unknown as Portal;
const PORTAL_WITHOUT_FIELD = {
    bitrixDeal: { bitrixfields: [] },
    company: { bitrixfields: [] },
} as unknown as Portal;

const makeStore = ({ dealProviderName = null as string | null } = {}) => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            portal: portalReducer,
            documentProvider: documentProviderReducer,
            snapshot: snapshotReducer,
            catalog: catalogReducer,
            rowSet: rowSetReducer,
            offerDocument: offerDocumentReducer,
            contractDocument: contractDocumentReducer,
            supplyReport: supplyReportReducer,
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(listenerMiddleware.middleware),
    });
    setupDealProviderListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupProviderChangeListener(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(
        appActions.setAppData({
            domain: 'gsirk.bitrix24.ru',
            dealId: DEAL_ID,
            user: { ID: '5' },
            deal: { ID: String(DEAL_ID), ...(dealProviderName ? { [FIELD_KEY]: dealProviderName } : {}) },
            company: null,
        } as unknown as InitApp),
    );
    // тип полного стора нужен только для dispatch thunk'ов: срезов здесь меньше
    return store as unknown as AppStore;
};
type Store = ReturnType<typeof makeStore>;

/** Список пришёл; currentId — выбор пользователя из настроек. */
const providersArrive = (store: Store, userProviderId: string) =>
    store.dispatch(documentProvidertAC.setFetched({ providers: PROVIDERS, currentId: userProviderId }));
const portalLoaded = (store: Store, portal: Portal = PORTAL) =>
    store.dispatch(initPortal.fulfilled(portal, 'req', { domain: 'gsirk.bitrix24.ru', deal: null }));
const portalFailed = (store: Store) =>
    store.dispatch(initPortal.rejected(null, 'req', { domain: 'gsirk.bitrix24.ru', deal: null }, 'ошибка'));

/** Запись слепка v2 с поставщиком (или без него). */
const recordWith = (providerOfRecord: SnapshotProvider | null): V1Record =>
    ({
        rows: JSON.stringify(
            serializeV2({
                state: {
                    regionCode: null,
                    contractCode: null,
                    supplyCode: null,
                    general: createSet('general', 'general'),
                    alternative: [],
                    templateId: null,
                    rqId: null,
                    pdf: null,
                    provider: providerOfRecord,
                },
                dealId: DEAL_ID,
                domain: 'gsirk.bitrix24.ru',
                userId: 5,
                savedAt: '2026-12-23T00:00:00.000Z',
            }),
        ),
    }) as unknown as V1Record;

const restoreDealSnapshot = (store: Store, record: V1Record) =>
    store.dispatch(restoreSnapshotRecord(record, { adoptProvider: true }) as never) as unknown as Promise<void>;
/** Вариант, период сервисного отдела, заготовка: та же раскладка без поставщика сделки. */
const restoreOtherRecord = (store: Store, record: V1Record) =>
    store.dispatch(restoreSnapshotRecord(record) as never) as unknown as Promise<void>;

const currentId = (store: Store) => store.getState().documentProvider.current?.id;
const dealFieldValue = (store: Store) =>
    (store.getState().app.bitrix.deal as Record<string, unknown> | null)?.[FIELD_KEY];

beforeEach(() => {
    dealApi.updateDeal.mockReset();
    dealApi.updateDeal.mockResolvedValue(undefined);
    settingsApi.write.mockReset();
    settingsApi.write.mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('выбор поставщика менеджером', () => {
    it('сразу пишется в поле сделки (название) и в настройку пользователя, локальная сделка обновлена', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        const warning = await store.dispatch(setCurrentProvider(IRKUTSK.id));

        expect(warning).toBeNull();
        expect(currentId(store)).toBe(IRKUTSK.id);
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, FIELD_KEY, IRKUTSK.name);
        expect(settingsApi.write).toHaveBeenCalledWith('gsirk.bitrix24.ru', 5, IRKUTSK.id);
        expect(dealFieldValue(store)).toBe(IRKUTSK.name);
    });

    it('повторный приход портала и списка (кэш обновился) выбор не откатывает', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        portalLoaded(store);
        store.dispatch(documentProvidertAC.setFetched({ providers: PROVIDERS, currentId: IRKUTSK.id }));

        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('запись в сделку не прошла — подсказка для тоста, выбор в сессии держится', async () => {
        dealApi.updateDeal.mockRejectedValue(new Error('Bitrix недоступен'));
        const store = makeStore({ dealProviderName: SPECIALIST.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        const warning = await store.dispatch(setCurrentProvider(IRKUTSK.id));

        expect(warning).toBe(DEAL_PROVIDER_SAVE_ERROR);
        expect(dealFieldValue(store)).toBe(SPECIALIST.name);
        // в сделке осталось прежнее название, но выбор этой сессии сильнее
        portalLoaded(store);
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('поля document_provider нет на портале — запись молча пропущена, подсказки нет', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store, PORTAL_WITHOUT_FIELD);

        const warning = await store.dispatch(setCurrentProvider(IRKUTSK.id));

        expect(warning).toBeNull();
        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('быстрая смена: в сделку уходит последний выбор, промежуточный пропущен', async () => {
        let finishFirst: () => void = () => undefined;
        dealApi.updateDeal.mockImplementationOnce(() => new Promise<void>(resolve => (finishFirst = resolve)));
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        const first = store.dispatch(setCurrentProvider(IRKUTSK.id));
        await new Promise(resolve => setTimeout(resolve, 0));
        const second = store.dispatch(setCurrentProvider(YUG.id));
        const third = store.dispatch(setCurrentProvider(SPECIALIST.id));
        finishFirst();
        await Promise.all([first, second, third]);

        expect(dealApi.updateDeal.mock.calls.map(call => call[2])).toEqual([IRKUTSK.name, SPECIALIST.name]);
        expect(currentId(store)).toBe(SPECIALIST.id);
        expect(dealFieldValue(store)).toBe(SPECIALIST.name);
    });

    it('поставщика нет в списке — ничего не меняется и не пишется', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        await store.dispatch(setCurrentProvider('99'));

        expect(currentId(store)).toBe(SPECIALIST.id);
        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(store.getState().documentProvider.pinned).toBe(false);
    });
});

describe('откат формы счёта (setDealProvider)', () => {
    it('пишет поставщика в сделку и не трогает настройку пользователя', async () => {
        const store = makeStore({ dealProviderName: IRKUTSK.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        expect(currentId(store)).toBe(IRKUTSK.id);

        await store.dispatch(setDealProvider(YUG.id));

        expect(currentId(store)).toBe(YUG.id);
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, FIELD_KEY, YUG.name);
        expect(settingsApi.write).not.toHaveBeenCalled();
    });
});

describe('поставщик при входе: сделка → слепок → пользователь → первый', () => {
    it('поле сделки сильнее слепка и пользователя', async () => {
        const store = makeStore({ dealProviderName: YUG.name });
        providersArrive(store, SPECIALIST.id);
        await restoreDealSnapshot(store, recordWith({ id: IRKUTSK.id, name: IRKUTSK.name }));
        portalLoaded(store);
        expect(currentId(store)).toBe(YUG.id);
    });

    it('сделка без поставщика — слепок сильнее настройки пользователя (слепок раньше портала)', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        await restoreDealSnapshot(store, recordWith({ id: IRKUTSK.id, name: IRKUTSK.name }));
        // пока портал не загружен, поставщик не меняется
        expect(currentId(store)).toBe(SPECIALIST.id);
        portalLoaded(store);
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('слепок пришёл после портала и списка — его поставщик ставится сразу', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await restoreDealSnapshot(store, recordWith({ id: IRKUTSK.id, name: IRKUTSK.name }));
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('портал упал — поставщик слепка всё равно применяется', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        await restoreDealSnapshot(store, recordWith({ id: IRKUTSK.id, name: null }));
        portalFailed(store);
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('id слепка не из списка — по названию; ни то ни другое — выбор пользователя', async () => {
        const byName = makeStore();
        providersArrive(byName, SPECIALIST.id);
        portalLoaded(byName);
        await restoreDealSnapshot(byName, recordWith({ id: '99', name: YUG.name }));
        expect(currentId(byName)).toBe(YUG.id);

        const unknown = makeStore();
        providersArrive(unknown, SPECIALIST.id);
        portalLoaded(unknown);
        await restoreDealSnapshot(unknown, recordWith({ id: '99', name: 'Нет такого' }));
        expect(currentId(unknown)).toBe(SPECIALIST.id);
    });

    it('старый слепок без поставщика — выбор пользователя', async () => {
        const store = makeStore();
        providersArrive(store, YUG.id);
        portalLoaded(store);
        await restoreDealSnapshot(store, recordWith(null));
        expect(currentId(store)).toBe(YUG.id);
        expect(store.getState().snapshot.provider).toBeNull();
    });

    it('при входе в сделку ничего не пишется', async () => {
        const store = makeStore({ dealProviderName: YUG.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await restoreDealSnapshot(store, recordWith({ id: IRKUTSK.id, name: IRKUTSK.name }));
        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(settingsApi.write).not.toHaveBeenCalled();
    });
});

describe('вариант и заготовка поставщика не меняют', () => {
    it('запись со своим поставщиком из списка: текущий остаётся', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        await restoreOtherRecord(store, recordWith({ id: YUG.id, name: YUG.name }));

        expect(currentId(store)).toBe(IRKUTSK.id);
        expect(store.getState().snapshot.provider).toBeNull();
    });

    it('запись с поставщиком не из списка или без поставщика: поставщик не пропадает', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        await restoreOtherRecord(store, recordWith({ id: '99', name: 'Чужой портал' }));
        expect(currentId(store)).toBe(SPECIALIST.id);
        await restoreOtherRecord(store, recordWith(null));
        expect(currentId(store)).toBe(SPECIALIST.id);
    });
});

describe('смена поставщика менеджером: номер счёта и готовые документы', () => {
    const settleDocuments = (store: Store) => {
        store.dispatch(contractDocumentActions.generateFailed('прежний поставщик'));
        store.dispatch(supplyReportActions.generateFailed('прежний поставщик'));
    };

    it('номер счёта сброшен, договор и отчёт о поставке устарели, поле invoice_number не тронуто', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        store.dispatch(offerDocumentActions.setInvoiceNumber('С-15'));
        store.dispatch(offerDocumentActions.setLastIssuedInvoiceNumber('С-16'));
        settleDocuments(store);

        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        const { offerDocument, contractDocument, supplyReport } = store.getState();
        expect(offerDocument.invoice.invoiceNumber).toBe('');
        expect(offerDocument.lastIssuedInvoiceNumber).toBeNull();
        expect(offerDocument.dealInvoiceNumberStale).toBe(true);
        expect(contractDocument.generate.status).toBe('idle');
        expect(supplyReport.generate.status).toBe('idle');
        // в сделку ушёл только поставщик
        expect(dealApi.updateDeal).toHaveBeenCalledTimes(1);
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, FIELD_KEY, IRKUTSK.name);
    });

    it('тот же поставщик, вход и откат формы счёта номер не сбрасывают', async () => {
        const store = makeStore({ dealProviderName: IRKUTSK.name });
        store.dispatch(offerDocumentActions.setInvoiceNumber('С-15'));
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        expect(currentId(store)).toBe(IRKUTSK.id);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        await store.dispatch(setDealProvider(YUG.id));

        expect(store.getState().offerDocument.invoice.invoiceNumber).toBe('С-15');
        expect(store.getState().offerDocument.dealInvoiceNumberStale).toBe(false);
    });
});
