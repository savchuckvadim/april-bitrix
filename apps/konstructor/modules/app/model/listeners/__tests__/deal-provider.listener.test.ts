import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';

const dealApi = vi.hoisted(() => ({ updateDeal: vi.fn() }));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => dealApi);
// номер, выданный без этой вкладки, проверяет invoice-number-reload.test.ts: здесь сделка не перечитывается
vi.mock('@/modules/entities/deal/lib/service/deal-read.service', () => ({ readDeal: async () => null }));

// слепка сделки на сервере нет: дописывать поставщика и номер некуда
vi.mock('@workspace/nest-konstructor-api', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/nest-konstructor-api')>()),
    customAxios: async () => ({ found: false, deal: null }),
}));

const settingsApi = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readChoice = settingsApi.read;
        writeChoice = settingsApi.write;
    },
}));

import type { IBXDeal } from '@bitrix/index';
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
    snapshotActions,
    snapshotReducer,
    type InvoiceNumberOwner,
    type SnapshotProvider,
    type V1Record,
} from '@/modules/entities/snapshot';
import {
    supplyReportActions,
    supplyReportReducer,
} from '@/modules/entities/supply-report-document';
import { selectInitialInvoiceNumber } from '@/modules/features/invoice-issue/model/invoice-issue.selectors';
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

const NUMBER_KEY = 'UF_CRM_INV_NUMBER';

const PORTAL = {
    bitrixDeal: {
        bitrixfields: [
            { code: 'document_provider', bitrixId: 'DOC_PROV', items: [] },
            { code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] },
        ],
    },
    company: { bitrixfields: [] },
} as unknown as Portal;
const PORTAL_WITHOUT_FIELD = {
    bitrixDeal: { bitrixfields: [] },
    company: { bitrixfields: [] },
} as unknown as Portal;

const dealWith = (dealProviderName: string | null, dealInvoiceNumber: string | null) => ({
    ID: String(DEAL_ID),
    ...(dealProviderName ? { [FIELD_KEY]: dealProviderName } : {}),
    ...(dealInvoiceNumber ? { [NUMBER_KEY]: dealInvoiceNumber } : {}),
});

const makeStore = ({
    dealProviderName = null as string | null,
    dealInvoiceNumber = null as string | null,
    /** Слепок сделки ещё читается; иначе его у сделки нет, пока тест не разложит свой */
    isSnapshotLoading = false,
    /** Конструктор открыт из компании: сделки ещё нет */
    isDealMissing = false,
} = {}) => {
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
            dealId: isDealMissing ? null : DEAL_ID,
            user: { ID: '5' },
            deal: isDealMissing ? null : dealWith(dealProviderName, dealInvoiceNumber),
            company: null,
        } as unknown as InitApp),
    );
    if (!isDealMissing) store.dispatch(isSnapshotLoading ? snapshotActions.started() : snapshotActions.none());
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

/** Запись слепка v2 с поставщиком (или без него) и владельцем номера счёта сделки. */
const recordWith = (
    providerOfRecord: SnapshotProvider | null,
    invoiceNumberOwner: InvoiceNumberOwner | null = null,
): V1Record =>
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
                    invoiceNumberOwner,
                },
                dealId: DEAL_ID,
                domain: 'gsirk.bitrix24.ru',
                userId: 5,
                savedAt: '2026-12-23T00:00:00.000Z',
            }),
        ),
    }) as unknown as V1Record;

const restoreDealSnapshot = (store: Store, record: V1Record) =>
    store.dispatch(restoreSnapshotRecord(record, { isDealSnapshot: true }) as never) as unknown as Promise<void>;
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
        expect(settingsApi.write).toHaveBeenCalledWith(
            'gsirk.bitrix24.ru',
            5,
            expect.objectContaining({ providerId: IRKUTSK.id, savedAt: expect.any(Number) }),
        );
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

describe('выбор поставщика: список после выбора, выбор до портала, подсказка о сбое', () => {
    it('список пришёл после выбора менеджера (кэш обновился) с id из настроек — выбор сессии держится', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        store.dispatch(documentProvidertAC.setFetched({ providers: PROVIDERS, currentId: SPECIALIST.id }));

        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('выбор до загрузки портала: запись ждёт портал и уходит последним выбором, без подсказки', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);

        expect(await store.dispatch(setCurrentProvider(YUG.id))).toBeNull();
        expect(await store.dispatch(setCurrentProvider(IRKUTSK.id))).toBeNull();
        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(store.getState().documentProvider.dealWritePending).toBe(true);

        portalLoaded(store);
        await vi.waitFor(() => expect(dealApi.updateDeal).toHaveBeenCalledTimes(1));
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, FIELD_KEY, IRKUTSK.name);
        expect(store.getState().documentProvider.dealWritePending).toBe(false);
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('выбор до портала, портал упал — писать некуда, молча, как при «поля нет»', async () => {
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);

        expect(await store.dispatch(setCurrentProvider(IRKUTSK.id))).toBeNull();
        portalFailed(store);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(dealApi.updateDeal).not.toHaveBeenCalled();
        expect(store.getState().documentProvider.dealWritePending).toBe(false);
        expect(currentId(store)).toBe(IRKUTSK.id);
    });

    it('упала запись, после которой выбрали ещё раз, — подсказки нет; последняя прошла — подсказки нет', async () => {
        let failFirst: (error: Error) => void = () => undefined;
        dealApi.updateDeal.mockImplementationOnce(() => new Promise<void>((_resolve, reject) => (failFirst = reject)));
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        const first = store.dispatch(setCurrentProvider(IRKUTSK.id));
        await new Promise(resolve => setTimeout(resolve, 0));
        const second = store.dispatch(setCurrentProvider(YUG.id));
        failFirst(new Error('сеть'));

        expect(await first).toBeNull();
        expect(await second).toBeNull();
        expect(dealFieldValue(store)).toBe(YUG.name);
    });

    it('упала запись последнего выбора — подсказка есть', async () => {
        dealApi.updateDeal.mockRejectedValue(new Error('сеть'));
        const store = makeStore();
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);

        expect(await store.dispatch(setCurrentProvider(IRKUTSK.id))).toBe(DEAL_PROVIDER_SAVE_ERROR);
    });
});

/**
 * Номер счёта привязан к поставщику: у каждого свой нумератор. Слепок сделки
 * помнит пару «номер — поставщик»; поле сделки invoice_number не стирается.
 */
describe('номер счёта и поставщик', () => {
    const settleDocuments = (store: Store) => {
        store.dispatch(contractDocumentActions.generateFailed('прежний поставщик'));
        store.dispatch(supplyReportActions.generateFailed('прежний поставщик'));
    };

    /** Запись слепка из состояния сессии, как её сделал бы buildCurrentSnapshotV2. */
    const persisted = (store: Store): V1Record => {
        const { documentProvider, snapshot } = store.getState();
        const current = documentProvider.current;
        return recordWith(current ? { id: current.id, name: current.name } : null, snapshot.invoiceNumberOwner);
    };

    it('смена поставщика без счёта: номер прежнего не подставляется, поле сделки не тронуто, документы устарели', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г1-15');
        settleDocuments(store);

        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        const state = store.getState();
        expect(selectInitialInvoiceNumber(state)).toBe('');
        expect(state.snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: SPECIALIST.id });
        expect(state.contractDocument.generate.status).toBe('idle');
        expect(state.supplyReport.generate.status).toBe('idle');
        // в сделку ушёл только поставщик: номер счёта не стирается
        expect(dealApi.updateDeal).toHaveBeenCalledTimes(1);
        expect(dealApi.updateDeal).toHaveBeenCalledWith(DEAL_ID, FIELD_KEY, IRKUTSK.name);
    });

    it('после перезагрузки номер прежнего поставщика по-прежнему не подставляется', async () => {
        const first = makeStore({ dealProviderName: SPECIALIST.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(first, SPECIALIST.id);
        portalLoaded(first);
        await first.dispatch(setCurrentProvider(IRKUTSK.id));
        const record = persisted(first);

        const next = makeStore({ dealProviderName: IRKUTSK.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(next, IRKUTSK.id);
        portalLoaded(next);
        await restoreDealSnapshot(next, record);

        expect(currentId(next)).toBe(IRKUTSK.id);
        expect(selectInitialInvoiceNumber(next.getState())).toBe('');
    });

    it('слепок записан до смены (без пары), номер взят после записи: номер — поставщика слепка', async () => {
        const store = makeStore({ dealProviderName: IRKUTSK.name, dealInvoiceNumber: 'Г1-16' });
        providersArrive(store, IRKUTSK.id);
        portalLoaded(store);
        await restoreDealSnapshot(
            store,
            recordWith({ id: SPECIALIST.id, name: SPECIALIST.name }, { number: 'Г1-15', providerId: SPECIALIST.id }),
        );

        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
    });

    it('старый слепок без поставщика и пары — номер сделки подставляется, как раньше', async () => {
        const store = makeStore({ dealProviderName: IRKUTSK.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, IRKUTSK.id);
        portalLoaded(store);
        await restoreDealSnapshot(store, recordWith(null));

        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г1-15');
    });

    it('откат формы счёта к прежнему поставщику: его номер снова годен', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        expect(selectInitialInvoiceNumber(store.getState())).toBe('');

        await store.dispatch(setDealProvider(SPECIALIST.id));

        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г1-15');
    });

    it('счёт, выданный на прежнего поставщика, пришёл после смены — новому его номер не подставляется', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        store.dispatch(offerDocumentActions.setLastIssuedInvoiceNumber({ number: 'Г1-16', providerId: SPECIALIST.id }));
        store.dispatch(snapshotActions.invoiceNumberOwned({ number: 'Г1-16', providerId: SPECIALIST.id }));

        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
        await store.dispatch(setCurrentProvider(SPECIALIST.id));
        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г1-16');
    });

    it('номер экрана КП прежнего поставщика скрыт у нового и возвращается с ним', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        store.dispatch(offerDocumentActions.setInvoiceNumber({ number: 'Г1-15', providerId: SPECIALIST.id }));

        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
        // поле экрана сохраняет номер: он вернётся вместе с поставщиком
        expect(store.getState().offerDocument.invoice.invoiceNumber).toBe('Г1-15');

        await store.dispatch(setCurrentProvider(SPECIALIST.id));
        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г1-15');
    });

    it('поставщика сменили до загрузки портала: номер сделки помечается прежним, когда портал пришёл', async () => {
        const store = makeStore({ dealProviderName: SPECIALIST.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, SPECIALIST.id);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        await store.dispatch(setCurrentProvider(YUG.id));
        expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();

        portalLoaded(store);
        await vi.waitFor(() =>
            expect(store.getState().snapshot.invoiceNumberOwner).toEqual({
                number: 'Г1-15',
                providerId: SPECIALIST.id,
            }),
        );
        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
    });

    it('сменили до портала, в сделке записан другой поставщик: номер его, а в поле сделки ушёл новый выбор', async () => {
        const store = makeStore({ dealProviderName: YUG.name, dealInvoiceNumber: 'Г3-15' });
        providersArrive(store, SPECIALIST.id);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        portalLoaded(store);
        await vi.waitFor(() => expect(dealFieldValue(store)).toBe(IRKUTSK.name));

        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г3-15', providerId: YUG.id });
        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
    });

    it('до портала выбрали того, кто и так записан в сделке: номер ему годится', async () => {
        const store = makeStore({ dealProviderName: YUG.name, dealInvoiceNumber: 'Г3-15' });
        providersArrive(store, SPECIALIST.id);
        await store.dispatch(setCurrentProvider(YUG.id));

        portalLoaded(store);
        await vi.waitFor(() =>
            expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г3-15', providerId: YUG.id }),
        );
        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г3-15');
    });

    it.each([null, 'Нет такого'])('сменили до портала, поставщик в сделке — %s: номер достаётся первому из прежних', async dealProviderName => {
        const store = makeStore({ dealProviderName, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, SPECIALIST.id);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        await store.dispatch(setCurrentProvider(YUG.id));

        portalLoaded(store);
        await vi.waitFor(() =>
            expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: SPECIALIST.id }),
        );
    });

    describe('слепок сделки ещё читается', () => {
        const flush = () => new Promise(resolve => setTimeout(resolve, 0));

        it('пометка ждёт его: номер остаётся поставщику слепка', async () => {
            const store = makeStore({ dealInvoiceNumber: 'Г3-15', isSnapshotLoading: true });
            providersArrive(store, SPECIALIST.id);
            portalLoaded(store);
            await store.dispatch(setCurrentProvider(IRKUTSK.id));
            await flush();
            expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();

            await restoreDealSnapshot(store, recordWith({ id: YUG.id, name: YUG.name }));
            await flush();

            // владелец известен по самому слепку, отдельная пара не нужна
            expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();
            expect(selectInitialInvoiceNumber(store.getState())).toBe('');
            await store.dispatch(setCurrentProvider(YUG.id));
            expect(selectInitialInvoiceNumber(store.getState())).toBe('Г3-15');
        });

        it('пара слепка сильнее догадки: смена до портала и до слепка её не перебивает', async () => {
            const owner = { number: 'Г3-15', providerId: YUG.id };
            const store = makeStore({ dealProviderName: SPECIALIST.name, dealInvoiceNumber: 'Г3-15', isSnapshotLoading: true });
            providersArrive(store, SPECIALIST.id);
            await store.dispatch(setCurrentProvider(IRKUTSK.id));
            portalLoaded(store);
            await flush();
            await restoreDealSnapshot(store, recordWith({ id: SPECIALIST.id, name: SPECIALIST.name }, owner));
            await flush();

            expect(store.getState().snapshot.invoiceNumberOwner).toEqual(owner);
        });

        it.each([
            ['слепок поставщика не помнит', (store: Store) => restoreDealSnapshot(store, recordWith(null))],
            ['слепок не прочитался', async (store: Store) => void store.dispatch(snapshotActions.failed('сеть'))],
        ])('%s: номер помечается прежним поставщиком', async (_title, finish) => {
            const store = makeStore({ dealInvoiceNumber: 'Г1-15', isSnapshotLoading: true });
            providersArrive(store, SPECIALIST.id);
            portalLoaded(store);
            await store.dispatch(setCurrentProvider(IRKUTSK.id));

            await finish(store);
            await vi.waitFor(() =>
                expect(store.getState().snapshot.invoiceNumberOwner).toEqual({
                    number: 'Г1-15',
                    providerId: SPECIALIST.id,
                }),
            );
        });
    });

    it('сделки нет: ждать нечего, номер появившейся потом сделки прежнему поставщику не достаётся', async () => {
        const store = makeStore({ isDealMissing: true });
        providersArrive(store, SPECIALIST.id);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));

        store.dispatch(appActions.setDeal(dealWith(null, 'Г2-1') as unknown as IBXDeal));
        store.dispatch(snapshotActions.none());
        portalLoaded(store);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();
    });

    it('тот же поставщик и откат формы номер сделки не помечают', async () => {
        const store = makeStore({ dealProviderName: IRKUTSK.name, dealInvoiceNumber: 'Г1-15' });
        providersArrive(store, SPECIALIST.id);
        portalLoaded(store);
        await store.dispatch(setCurrentProvider(IRKUTSK.id));
        await store.dispatch(setDealProvider(YUG.id));

        expect(store.getState().snapshot.invoiceNumberOwner).toBeNull();
    });
});
