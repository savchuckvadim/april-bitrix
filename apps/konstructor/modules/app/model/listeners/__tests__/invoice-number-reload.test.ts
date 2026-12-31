import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogActions, catalogFromOldInit, catalogReducer } from '@/modules/entities/catalog';
import { complectVariantReducer } from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { defaultComposition } from '@/modules/entities/composition';
import { contractDocumentReducer } from '@/modules/entities/contract-document';
import {
    adoptIssuedInvoiceNumber,
    offerDocumentActions,
    offerDocumentReducer,
    saveOfferInvoiceField,
    selectDealInvoiceNumber,
    selectOfferInvoice,
    setOfferInvoiceNumber,
} from '@/modules/entities/offer-document';
import { selectDealInvoiceNumberOwner } from '@/modules/entities/offer-document/lib/select-invoice';
import { EMPTY_RECIPIENT } from '@/modules/entities/offer-document/model/types';
import { offerPdfReducer } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { initPortal, portalReducer, type Portal } from '@/modules/entities/portal';
import {
    documentProviderReducer,
    documentProvidertAC,
    setCurrentProvider,
    setDealProvider,
    type Provider,
} from '@/modules/entities/provider';
import { buildGarantRow, createSet, rowSetActions, rowSetReducer } from '@/modules/entities/row-set';
import { serviceOfferReducer } from '@/modules/entities/service-offer';
import {
    parseSnapshotV2,
    restoreSnapshot,
    saveSnapshot,
    serializeV2,
    snapshotActions,
    snapshotReducer,
    type InvoiceNumberOwner,
} from '@/modules/entities/snapshot';
import legacyRecord from '@/modules/entities/snapshot/lib/__fixtures__/legacy-deal.v1.json';
import type { SnapshotUpsertDto } from '@/modules/entities/snapshot/model/dto';
import { supplyReportReducer } from '@/modules/entities/supply-report-document';
import { selectInitialInvoiceNumber } from '@/modules/features/invoice-issue/model/invoice-issue.selectors';
import { setupInvoiceOwnerListener } from '../invoice-owner.listener';
import { setupDealProviderListener, setupProviderChangeListener } from '../start-store-listeners';

/**
 * Чей номер счёта в сделке после перезагрузки: номер одного поставщика другому
 * не предлагается, свой остаётся на месте. Сервер, сделка Битрикса и браузер
 * заменены памятью, «перезагрузка» — новый стор поверх той же памяти.
 */

const DOMAIN = 'gsirk.bitrix24.ru';
const DEAL_ID = 37898;
const PROVIDER_KEY = 'UF_CRM_DOC_PROV';
const NUMBER_KEY = 'UF_CRM_INV_NUMBER';
const A = { id: '1', rqId: '1', name: 'Гарант-Специалист', domain: DOMAIN, withTax: false } as Provider;
const B = { id: '2', rqId: '2', name: 'Гарант-Юг', domain: DOMAIN, withTax: false } as Provider;
const C = { id: '3', rqId: '3', name: 'Гарант-Сервис', domain: DOMAIN, withTax: false } as Provider;
const CATALOG = catalogFromOldInit(oldInit);
const PORTAL = {
    bitrixDeal: {
        bitrixfields: [
            { code: 'document_provider', bitrixId: 'DOC_PROV', items: [] },
            { code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] },
        ],
    },
    company: { bitrixfields: [] },
} as unknown as Portal;

const mocks = vi.hoisted(() => ({ find: vi.fn(), upsert: vi.fn(), updateDeal: vi.fn(), readDeal: vi.fn() }));
vi.mock('@workspace/nest-konstructor-api', async importOriginal => {
    const original = await importOriginal<typeof import('@workspace/nest-konstructor-api')>();
    return {
        ...original,
        customAxios: (config: { method: string; data?: unknown }) =>
            config.method === 'POST' ? mocks.upsert(config.data) : mocks.find(),
        getKonstructorDeal: () => ({
            ...original.getKonstructorDeal(),
            innerDealFind: mocks.find,
            innerDealUpsert: mocks.upsert,
        }),
    };
});
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
vi.mock('@/modules/entities/deal/lib/service/deal-read.service', () => ({ readDeal: mocks.readDeal }));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readChoice = async () => null;
        writeChoice = async () => undefined;
    },
}));

type ServerRow = Partial<SnapshotUpsertDto>;
/** Запись слепка сделки на сервере; null — её нет */
let row: ServerRow | null;
/** Поля сделки в Битриксе */
let deal: Record<string, string>;

const memoryStorage = () => {
    const data = new Map<string, string>();
    return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
    };
};
/** Другой компьютер или очищенный браузер: копии пары нет */
const otherBrowser = () => vi.stubGlobal('localStorage', memoryStorage());

const putSnapshot = (provider: Provider | null, invoiceNumberOwner: InvoiceNumberOwner | null = null) => {
    const snapshot = serializeV2({
        state: {
            regionCode: null,
            contractCode: null,
            supplyCode: null,
            general: createSet('general', 'general'),
            alternative: [],
            templateId: null,
            rqId: null,
            pdf: null,
            provider,
            invoiceNumberOwner,
        },
        dealId: DEAL_ID,
        domain: DOMAIN,
        userId: 5,
        savedAt: '2026-12-23T00:00:00.000Z',
    });
    row = { dealId: DEAL_ID, userId: 5, rows: JSON.stringify(snapshot) };
};
const recorded = () => parseSnapshotV2(row?.rows);

const settle = async () => {
    for (let step = 0; step < 5; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};

/** Открыть конструктор на сделке: портал, поставщики и слепок загружены. */
const open = async () => {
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
            offerPdf: offerPdfReducer,
            serviceOffer: serviceOfferReducer,
            complectVariant: complectVariantReducer,
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(listenerMiddleware.middleware),
    }) as unknown as AppStore;
    setupDealProviderListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupProviderChangeListener(listenerMiddleware as ListenerMiddlewareInstance);
    setupInvoiceOwnerListener(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(catalogActions.setCatalog(CATALOG));
    store.dispatch(
        appActions.setAppData({
            domain: DOMAIN,
            dealId: DEAL_ID,
            user: { ID: '5' },
            deal: { ID: String(DEAL_ID), ...deal },
            company: null,
        } as unknown as InitApp),
    );
    store.dispatch(documentProvidertAC.setFetched({ providers: [A, B, C], currentId: A.id }));
    store.dispatch(initPortal.fulfilled(PORTAL, 'req', { domain: DOMAIN, deal: null }));
    await store.dispatch(restoreSnapshot({ domain: DOMAIN, dealId: DEAL_ID }));
    await settle();
    return store;
};

const choose = async (store: AppStore, provider: Provider) => {
    await store.dispatch(setCurrentProvider(provider.id));
    await settle();
};
/** Номер, который форма счёта и экран КП предложат этому поставщику. */
const numberFor = async (store: AppStore, provider: Provider) => {
    if (store.getState().documentProvider.current?.id !== provider.id) await choose(store, provider);
    return selectInitialInvoiceNumber(store.getState());
};

/** Обычное сохранение сделки: сборка уходит в слепок целиком. */
const saveBuild = (store: AppStore) => {
    const row = buildGarantRow({
        catalog: CATALOG,
        regionCode: 'stv',
        withTax: false,
        key: 'general_main',
        setId: 'general',
        role: 'main',
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'abonYear',
        composition: defaultComposition(CATALOG.complects.byCode['buh']!),
    });
    store.dispatch(rowSetActions.upsertRow(row!));
    return store.dispatch(saveSnapshot());
};
/** Экран КП взял номер сделки и его поставщика (initOfferDocument). */
const openOfferScreen = (store: AppStore) => {
    const state = store.getState();
    store.dispatch(
        offerDocumentActions.setDefaults({
            recipient: EMPTY_RECIPIENT,
            invoice: { invoiceNumber: selectDealInvoiceNumber(state) },
            invoiceNumberProviderId: selectDealInvoiceNumberOwner(state),
        }),
    );
};
/** Чтение сделки, которое отвечает, когда скажут. */
const heldDealRead = () => {
    let answer: (value: unknown) => void = () => undefined;
    mocks.readDeal.mockReturnValueOnce(new Promise(resolve => (answer = resolve)));
    return (number: string) => answer({ ID: String(DEAL_ID), ...deal, [NUMBER_KEY]: number });
};

beforeEach(() => {
    vi.resetAllMocks();
    row = null;
    deal = {};
    otherBrowser();
    mocks.find.mockImplementation(async () => ({ found: Boolean(row), deal: row }));
    mocks.upsert.mockImplementation(async (dto: SnapshotUpsertDto) => {
        row = dto;
    });
    mocks.updateDeal.mockImplementation(async (_dealId: number, key: string, value: string) => {
        deal[key] = value;
    });
    mocks.readDeal.mockImplementation(async () => ({ ID: String(DEAL_ID), ...deal }));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
    vi.unstubAllGlobals();
});

describe('пары в слепке нет: её помнит браузер', () => {
    it.each<[string, () => void]>([
        ['слепка нет', () => undefined],
        ['слепок v1', () => void (row = { ...(legacyRecord as unknown as ServerRow), dealId: DEAL_ID, domain: DOMAIN })],
        ['слепок v2 без поставщика, запись не дошла', () => {
            putSnapshot(null);
            mocks.upsert.mockRejectedValue(new Error('сеть'));
        }],
    ])('%s: сменили поставщика и перезагрузили — номер А поставщику Б не предлагается', async (_title, prepare) => {
        prepare();
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const first = await open();
        expect(await numberFor(first, A)).toBe('Г1-15');
        await choose(first, B);

        const next = await open();

        expect(next.getState().documentProvider.current?.id).toBe(B.id);
        expect(await numberFor(next, B)).toBe('');
        expect(await numberFor(next, A)).toBe('Г1-15');
    });

    it('вторая вкладка сохранила слепок со старой парой: номер остаётся за тем, кому выдан', async () => {
        putSnapshot(A, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const first = await open();
        await choose(first, B);
        await first.dispatch(adoptIssuedInvoiceNumber({ number: 'Г2-7', providerId: B.id, isWrittenByServer: false }));
        await settle();
        putSnapshot(A, { number: 'Г1-15', providerId: A.id });

        const next = await open();

        expect(await numberFor(next, B)).toBe('Г2-7');
        expect(await numberFor(next, A)).toBe('');
    });
});

describe('номер взяли после смены поставщика, а пара до сервера не дошла', () => {
    it('ответ сервера потерялся: номер считается номером нового поставщика и в другом браузере', async () => {
        putSnapshot(A, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const first = await open();
        await choose(first, B);
        expect(recorded()).toMatchObject({
            providerId: B.id,
            providerName: B.name,
            invoiceNumberOwner: { number: 'Г1-15', providerId: A.id },
        });
        // счёт выдан на Б, сервер записал номер в сделку, вкладку закрыли
        deal[NUMBER_KEY] = 'Г2-7';
        otherBrowser();

        const next = await open();

        expect(await numberFor(next, B)).toBe('Г2-7');
        expect(await numberFor(next, A)).toBe('');
    });

    it('слепок знал владельца только по своему поставщику: при смене пара записана явно', async () => {
        putSnapshot(A);
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        await choose(await open(), B);
        otherBrowser();

        const next = await open();

        expect(await numberFor(next, B)).toBe('');
        expect(await numberFor(next, A)).toBe('Г1-15');
    });

    it('форма счёта вернула прежнего поставщика: он возвращается и в слепок', async () => {
        putSnapshot(A);
        deal = { [PROVIDER_KEY]: A.name };
        const store = await open();
        await choose(store, B);
        expect(recorded()?.providerId).toBe(B.id);

        await store.dispatch(setDealProvider(A.id));
        await settle();

        expect(recorded()?.providerId).toBe(A.id);
    });

    it('чей номер, неизвестно (откат без смены менеджером): поставщик слепка не меняется', async () => {
        putSnapshot(null);
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await open();

        await store.dispatch(setDealProvider(B.id));
        await settle();

        expect(recorded()?.providerId).toBeUndefined();
    });
});

describe('номер сделки сменился без этой вкладки', () => {
    const A_NUMBER = { number: 'Г1-15', providerId: A.id };
    const NEW_NUMBER = 'Г1-16';
    /** Вкладка открыта на Г1-15 поставщика А, дальше сделку меняют без неё. */
    const openOnA = async () => {
        putSnapshot(A, A_NUMBER);
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: A_NUMBER.number };
        return open();
    };
    const expectNumberOfA = async () => {
        const next = await open();
        expect(await numberFor(next, B)).toBe('');
        expect(await numberFor(next, A)).toBe(NEW_NUMBER);
    };

    it('ответ на выдачу потерян на А, затем А → Б: номер остаётся за А и в другом браузере', async () => {
        const store = await openOnA();
        deal[NUMBER_KEY] = NEW_NUMBER;

        await choose(store, B);

        expect(selectInitialInvoiceNumber(store.getState())).toBe('');
        expect(recorded()).toMatchObject({
            providerId: B.id,
            invoiceNumberOwner: { number: NEW_NUMBER, providerId: A.id },
        });
        otherBrowser();
        await expectNumberOfA();
    });

    it('счёт на А выдан в другой вкладке: старая вкладка его пару не затирает', async () => {
        const stale = await openOnA();
        const fresh = await open();
        await fresh.dispatch(adoptIssuedInvoiceNumber({ number: NEW_NUMBER, providerId: A.id, isWrittenByServer: false }));
        await settle();

        await choose(stale, B);

        expect(recorded()?.invoiceNumberOwner).toEqual({ number: NEW_NUMBER, providerId: A.id });
        await expectNumberOfA();
        otherBrowser();
        await expectNumberOfA();
    });

    it('в другой вкладке сменили поставщика и выдали счёт на Б: номер остаётся за Б, когда старая уходит на В', async () => {
        const stale = await openOnA();
        putSnapshot(B, { number: 'Г2-7', providerId: B.id });
        deal[NUMBER_KEY] = 'Г2-7';

        await choose(stale, C);

        expect(recorded()).toMatchObject({
            providerId: C.id,
            invoiceNumberOwner: { number: 'Г2-7', providerId: B.id },
        });
        expect(await numberFor(stale, A)).toBe('');
        expect(await numberFor(stale, B)).toBe('Г2-7');
    });

    it('записи на сервере нет: пару соседней вкладки помнит браузер', async () => {
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const stale = await open();
        const fresh = await open();
        await choose(fresh, B);
        await fresh.dispatch(adoptIssuedInvoiceNumber({ number: 'Г2-7', providerId: B.id, isWrittenByServer: false }));
        await settle();

        await choose(stale, C);

        const next = await open();
        expect(await numberFor(next, A)).toBe('');
        expect(await numberFor(next, C)).toBe('');
        expect(await numberFor(next, B)).toBe('Г2-7');
    });

    it('сделка не прочиталась: поставщик и более новая пара записи остаются', async () => {
        const stale = await openOnA();
        putSnapshot(A, { number: NEW_NUMBER, providerId: A.id });
        deal[NUMBER_KEY] = NEW_NUMBER;
        mocks.readDeal.mockResolvedValue(null);

        await choose(stale, B);

        expect(recorded()).toMatchObject({
            providerId: A.id,
            invoiceNumberOwner: { number: NEW_NUMBER, providerId: A.id },
        });
        otherBrowser();
        await expectNumberOfA();
    });

    it.each(['Г1-15', NEW_NUMBER])('пока читалась сделка, здесь выдан счёт: прочитанный %s его номер не перетирает', async read => {
        const store = await openOnA();
        const answer = heldDealRead();
        await choose(store, B);
        await store.dispatch(adoptIssuedInvoiceNumber({ number: 'Г2-7', providerId: B.id, isWrittenByServer: true }));

        answer(read);
        await settle();

        expect(selectInitialInvoiceNumber(store.getState())).toBe('Г2-7');
        expect(recorded()).toMatchObject({
            providerId: B.id,
            invoiceNumberOwner: { number: 'Г2-7', providerId: B.id },
        });
    });
});

describe('действия, пока смена поставщика не записана', () => {
    const A_NUMBER = { number: 'Г1-15', providerId: A.id };
    const openOnA = async () => {
        putSnapshot(A, A_NUMBER);
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: A_NUMBER.number };
        return open();
    };

    it.each<[string, Provider, () => void]>([
        ['ответ на выдачу потерян, номер А', A, () => undefined],
        ['на другом компьютере счёт выдан на Б', B, () => putSnapshot(B, { number: 'Г9-1', providerId: B.id })],
    ])('сохранили сразу после смены (%s): номер новому поставщику не достался', async (_title, owner, elsewhere) => {
        const store = await openOnA();
        const answer = heldDealRead();
        elsewhere();
        deal[NUMBER_KEY] = 'Г9-1';
        await choose(store, C);

        const saved = saveBuild(store);
        await settle();
        answer('Г9-1');
        expect(await saved).toBe(true);
        await settle();

        expect(recorded()).toMatchObject({
            providerId: C.id,
            invoiceNumberOwner: { number: 'Г9-1', providerId: owner.id },
        });
        expect(recorded()?.general.rows).toHaveLength(1);
        otherBrowser();
        const next = await open();
        expect(await numberFor(next, C)).toBe('');
        expect(await numberFor(next, owner)).toBe('Г9-1');
    });

    it('смены нет: сохранение уходит сразу и сделку не перечитывает', async () => {
        const store = await openOnA();
        mocks.find.mockClear();

        expect(await saveBuild(store)).toBe(true);

        expect(mocks.readDeal).not.toHaveBeenCalled();
        expect(mocks.find).not.toHaveBeenCalled();
        expect(recorded()?.invoiceNumberOwner).toEqual(A_NUMBER);
    });

    it('быстро А → Б → В, слепка нет, на А выдан счёт без ответа: незнакомый номер остаётся за А', async () => {
        deal = { [PROVIDER_KEY]: A.name };
        const store = await open();
        const answer = heldDealRead();
        await choose(store, B);
        deal[NUMBER_KEY] = 'Г1-16';
        await choose(store, C);
        answer('Г1-16');
        await settle();

        const next = await open();
        expect(await numberFor(next, C)).toBe('');
        expect(await numberFor(next, B)).toBe('');
        expect(await numberFor(next, A)).toBe('Г1-16');
    });

    it.each<[string, boolean]>([
        ['сделка ещё читалась', true],
        ['сделка не прочиталась', false],
    ])('форма счёта вернула поставщика (%s): номер другого компьютера не присвоен', async (_title, isRead) => {
        const store = await openOnA();
        putSnapshot(B, { number: 'Г2-7', providerId: B.id });
        deal[NUMBER_KEY] = 'Г2-7';
        const answer = isRead ? heldDealRead() : null;
        if (!isRead) mocks.readDeal.mockResolvedValue(null);
        await choose(store, C);

        await store.dispatch(setDealProvider(A.id));
        answer?.('Г2-7');
        await settle();

        otherBrowser();
        const next = await open();
        expect(await numberFor(next, A)).toBe('');
        expect(await numberFor(next, B)).toBe('Г2-7');
    });

    it('зашли в поле номера и вышли: номер, выданный на другом компьютере, в сделке остаётся', async () => {
        const store = await openOnA();
        openOfferScreen(store);
        putSnapshot(B, { number: 'Г2-7', providerId: B.id });
        deal[NUMBER_KEY] = 'Г2-7';

        await store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        await settle();

        expect(deal[NUMBER_KEY]).toBe('Г2-7');
        expect(recorded()?.invoiceNumberOwner).toEqual({ number: 'Г2-7', providerId: B.id });
    });

    it('владелец неизвестен, счёт на Б выдан на другом компьютере: выход из поля номера его паре не мешает', async () => {
        putSnapshot(null);
        deal = { [PROVIDER_KEY]: A.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await open();
        openOfferScreen(store);
        putSnapshot(B, { number: 'Г2-7', providerId: B.id });
        deal[NUMBER_KEY] = 'Г2-7';

        await store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        await settle();

        otherBrowser();
        const next = await open();
        expect(await numberFor(next, A)).toBe('');
        expect(await numberFor(next, B)).toBe('Г2-7');
    });

    it.each<[string, boolean]>([
        ['прежняя запись ещё в пути', false],
        ['ответ прежней записи потерян', true],
    ])('ввели номер и вернули прежний (%s): в сделке тот, что на экране', async (_title, isAnswerLost) => {
        const store = await openOnA();
        openOfferScreen(store);
        let answer: () => void = () => undefined;
        mocks.updateDeal.mockImplementationOnce(async (_dealId: number, key: string, value: string) => {
            deal[key] = value;
            if (isAnswerLost) throw new Error('Network Error');
            await new Promise<void>(resolve => (answer = resolve));
        });
        store.dispatch(setOfferInvoiceNumber('Г1-99'));
        const first = store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        await settle();

        store.dispatch(setOfferInvoiceNumber('Г1-15'));
        const second = store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        answer();
        await Promise.all([first, second]);

        expect(selectOfferInvoice(store.getState()).invoiceNumber).toBe('Г1-15');
        expect(deal[NUMBER_KEY]).toBe('Г1-15');
    });

    it('сделка прочиталась со второго раза: номер соседней вкладки остаётся за А', async () => {
        const store = await openOnA();
        deal[NUMBER_KEY] = 'Г1-16';
        mocks.readDeal.mockResolvedValueOnce(null);

        await choose(store, B);

        expect(recorded()).toMatchObject({
            providerId: B.id,
            invoiceNumberOwner: { number: 'Г1-16', providerId: A.id },
        });
    });
});

describe('слепок при входе не прочитался', () => {
    const openWithFailedRead = async () => {
        mocks.find.mockRejectedValueOnce(new Error('сеть'));
        const store = await open();
        expect(store.getState().snapshot.status).toBe('error');
        return store;
    };

    it.each<[string, InvoiceNumberOwner | null]>([
        ['парой', { number: 'Г1-15', providerId: A.id }],
        ['поставщиком слепка', null],
    ])('запись помнит владельца %s: догадка её не затирает', async (_title, owner) => {
        putSnapshot(A, owner);
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const first = await openWithFailedRead();
        await choose(first, C);

        expect(first.getState().snapshot.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: A.id });
        expect(recorded()).toMatchObject({
            providerId: C.id,
            invoiceNumberOwner: { number: 'Г1-15', providerId: A.id },
        });

        const next = await open();
        expect(await numberFor(next, B)).toBe('');
        expect(await numberFor(next, A)).toBe('Г1-15');
    });

    it('поставщика не меняли, сохранили: пара записи не стёрта', async () => {
        putSnapshot(B, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await openWithFailedRead();

        await saveBuild(store);

        expect(recorded()?.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: A.id });
    });

    it('вышли из поля номера без правки: владелец записи не меняется', async () => {
        putSnapshot(B, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await openWithFailedRead();
        openOfferScreen(store);

        await store.dispatch(saveOfferInvoiceField('invoiceNumber'));
        await settle();

        expect(recorded()?.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: A.id });
    });

    it('сохранение ждёт сверку, началось новое: в записи остаётся новая сборка', async () => {
        putSnapshot(B, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await openWithFailedRead();
        let failCheck: (error: Error) => void = () => undefined;
        mocks.find.mockReturnValueOnce(new Promise((_resolve, reject) => (failCheck = reject)));

        store.dispatch(snapshotActions.setRqId(111));
        const older = saveBuild(store);
        await settle();
        store.dispatch(snapshotActions.setRqId(222));
        expect(await saveBuild(store)).toBe(true);
        failCheck(new Error('обрыв'));

        expect(await older).toBe(true);
        await settle();
        expect(recorded()?.rqId).toBe(222);
        expect(recorded()?.invoiceNumberOwner).toEqual({ number: 'Г1-15', providerId: A.id });
    });

    it.each<[string, boolean]>([
        ['проверка ещё идёт', false],
        ['проверка сорвалась', true],
    ])('сменили поставщика и сохранили (%s): догадка запись не перебила', async (_title, isCheckFailed) => {
        putSnapshot(B, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await openWithFailedRead();
        if (isCheckFailed) {
            mocks.find.mockRejectedValueOnce(new Error('сеть'));
            await choose(store, C);
        } else {
            void store.dispatch(setCurrentProvider(C.id));
        }

        await saveBuild(store);
        await settle();

        expect(recorded()).toMatchObject({
            providerId: C.id,
            invoiceNumberOwner: { number: 'Г1-15', providerId: A.id },
        });
        expect(await numberFor(store, B)).toBe('');
    });

    it('запись опровергла догадку: экран КП тоже знает владельца', async () => {
        putSnapshot(B, { number: 'Г1-15', providerId: A.id });
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г1-15' };
        const store = await openWithFailedRead();
        openOfferScreen(store);
        expect(selectOfferInvoice(store.getState()).invoiceNumber).toBe('Г1-15');
        await choose(store, C);

        await choose(store, B);
        expect(selectOfferInvoice(store.getState()).invoiceNumber).toBe('');
        await choose(store, A);
        expect(selectOfferInvoice(store.getState()).invoiceNumber).toBe('Г1-15');
    });

    it('записи на сервере нет: догадку помнит браузер', async () => {
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г2-1' };
        await choose(await openWithFailedRead(), C);

        const next = await open();

        expect(await numberFor(next, C)).toBe('');
        expect(await numberFor(next, B)).toBe('Г2-1');
    });

    it('запись владельца не знает: номер остаётся за прежним поставщиком', async () => {
        putSnapshot(null);
        deal = { [PROVIDER_KEY]: B.name, [NUMBER_KEY]: 'Г2-1' };
        await choose(await openWithFailedRead(), C);

        expect(recorded()?.invoiceNumberOwner).toEqual({ number: 'Г2-1', providerId: B.id });
    });
});
