import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appReducer } from '@/modules/app/model/AppSlice';
import { setupVariantListeners } from '@/modules/app/model/listeners/variants.listener';
import type { AppStore } from '@/modules/app/model/store';
import { catalogReducer } from '@/modules/entities/catalog';
import {
    closeComplectVariant,
    COMPLECT_MODE,
    COMPLECT_VARIANT_STAGE,
    complectVariantActions,
    complectVariantReducer,
    createComplectVariant,
    DEFAULT_COMPLECT_COMPOSITION,
    deleteComplectVariant,
    fetchComplectVariants,
    openComplectVariant,
    saveComplectComposition,
    selectModeVariantParticipants,
    selectVariantDeleteBlocker,
    selectVariantRecords,
    selectVariantStageOf,
    setComplectVariantStage,
    startNewVariant,
    type ComplectComposition,
    type ComplectVariantItem,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant';
import { contractDocumentReducer } from '@/modules/entities/contract-document';
import { selectVariantsUnknownNote } from '@/modules/entities/contract-document/lib/select-contract-layout';
import { rootStateWith } from '@/modules/entities/document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '@/modules/entities/document-payload/lib/__fixtures__/two-garant-set';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { offerPdfReducer } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { portalReducer, type Portal } from '@/modules/entities/portal';
import { documentProviderReducer } from '@/modules/entities/provider';
import { rowSetActions, rowSetReducer } from '@/modules/entities/row-set';
import { serviceOfferActions, serviceOfferReducer, setServicePeriod } from '@/modules/entities/service-offer';
import { parseSnapshotV2, restoreSnapshot, saveSnapshot, serializeV2, snapshotReducer, type SnapshotV2 } from '@/modules/entities/snapshot';
import type { SnapshotUpsertDto } from '@/modules/entities/snapshot/model/dto';
import type { SnapshotDocumentDrafts } from '@/modules/entities/snapshot/model/types';
import { supplyReportReducer } from '@/modules/entities/supply-report-document/model/SupplyReportSlice';
import { selectOpenVariantConfirm } from '@/modules/features/complect-variant-select/model/open-variant.selectors';
import { dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import { selectEntryAutoOpenVariantId } from '../entry.selectors';

/**
 * Варианты комплекта в двух периодах отдела сервиса: запись варианта одна, а
 * набор, открытый вариант, режим и «Отклонён» у каждого периода свои. База
 * конструктора и Битрикс заменены памятью, слайсы и слушатели настоящие.
 */

const DEAL_ID = 226943;
const SMART_ID = 77;
const DOMAIN = 'gsr.bitrix24.ru';
const A = 5001;
const B = 5002;
/** Номер, который Битрикс даст элементу нового варианта. */
const CREATED = 5003;

const mocks = vi.hoisted(() => ({ find: vi.fn(), list: vi.fn(), upsert: vi.fn(), variants: vi.fn(), settings: vi.fn() }));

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
vi.mock('@/modules/entities/service-offer/lib/service/service-offer-item.service', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/service-offer/lib/service/service-offer-item.service')>()),
    readServiceOfferItem: async () => ({ id: 77 }),
}));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readChoice = async () => null;
        writeChoice = async () => undefined;
    },
}));
vi.mock('@/modules/shared/lib/with-attempts.util', () => ({ withAttempts: <T>(run: () => Promise<T>) => run() }));

/** Что лежит на сервере и в Битриксе. */
interface Server {
    /** Слепки: ключ — элемент следующего периода, у самой сделки пусто */
    snapshots: Record<string, Partial<SnapshotUpsertDto>>;
    /** Колонка rows записей вариантов */
    variants: Record<number, string>;
    /** Настройки сборки сделки */
    settings: ComplectComposition | null;
    items: ComplectVariantItem[];
    /** Товарные строки элементов смарта вариантов */
    products: Record<number, unknown>;
}
let server: Server;

vi.mock('@/modules/entities/complect-variant/lib/api/complect-variant-helper', () => ({
    ComplectVariantHelper: class {
        listRecords = async () => mocks.variants();
        listItems = async () => structuredClone(server.items);
        getComposition = async () => mocks.settings();
        saveComposition = async (_domain: string, _dealId: number, settings: ComplectComposition) => {
            server.settings = structuredClone(settings);
        };
        saveRecord = async (snapshot: SnapshotV2, variantSmartId: number) => {
            server.variants[variantSmartId] = JSON.stringify(snapshot);
            return variantRecord(variantSmartId);
        };
        createItem = async (_type: number, _dealId: number, title: string) => {
            const item = { id: CREATED, title, stageId: 'DT1050_1:DRAFT' };
            server.items.push(item);
            return { ...item };
        };
        updateItemStage = async (_type: number, itemId: number, stageId: string) => {
            server.items = server.items.map(item => (item.id === itemId ? { ...item, stageId } : item));
        };
        writeProductRows = async (_type: number, variantSmartId: number, rows: unknown) => {
            server.products[variantSmartId] = rows;
        };
        deleteRecord = async ({ variantSmartId }: { variantSmartId: number }) => {
            delete server.variants[variantSmartId];
            return { deleted: true };
        };
        deleteItem = async (_type: number, itemId: number) => {
            server.items = server.items.filter(item => item.id !== itemId);
        };
    },
}));

const variantRecord = (variantSmartId: number) =>
    ({ id: variantSmartId, variantSmartId, rows: server.variants[variantSmartId] }) as ComplectVariantRecordDto;

const PORTAL = {
    bitrixDeal: { bitrixfields: [] },
    company: { bitrixfields: [] },
    smarts: [
        {
            type: 'service_offer',
            group: 'sales',
            entityTypeId: 1042,
            bitrixfields: [
                { id: 0, code: 'contract_start', type: 'datetime', name: '', title: '', bitrixId: '11_START', bitrixCamelId: 'ufCrm11Start', items: [], bitrixfielditems: [] },
            ],
        },
        { type: 'complect_variant', group: 'sales', entityTypeId: 1050, bitrixfields: [] },
    ],
    rpas: [],
} as unknown as Portal;

const generalOf = (complectCode: string) =>
    syncedGeneral([garantRowOf('general_main', 'main', complectCode, compositionOf(complectCode))]);
const BUH = generalOf('buh');
const UR = generalOf('ur');
const PROF = generalOf('professional');
const BASE = rootStateWith(BUH);

const snapshotOf = (general: typeof BUH, serviceSmartId: number | null = null, documents: SnapshotDocumentDrafts | null = null) =>
    JSON.stringify(
        serializeV2({
            state: {
                regionCode: 'stv',
                contractCode: null,
                supplyCode: null,
                general,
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
            serviceSmartId,
            savedAt: '2026-12-31T00:00:00.000Z',
        }),
    );
const snapshotRow = (serviceSmartId: number | null, rows: string): Partial<SnapshotUpsertDto> => ({
    domain: DOMAIN,
    dealId: DEAL_ID,
    userId: 5,
    serviceSmartId,
    rows,
});

const settle = async () => {
    for (let step = 0; step < 12; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};

/** Конструктор открыт на сделке сервиса: слепок сделки на экране, варианты загружены, совпавший вариант открыт. */
const open = async () => {
    const listenerMiddleware = createListenerMiddleware();
    const smartId = Object.values(server.snapshots).find(row => row.serviceSmartId)?.serviceSmartId ?? null;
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
            app: { ...BASE.app, domain: DOMAIN, dealId: DEAL_ID, department: APP_DEP.SERVICE },
            portal: { ...BASE.portal, current: PORTAL, status: 'succeeded' as const },
            documentProvider: BASE.documentProvider,
            catalog: BASE.catalog,
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(listenerMiddleware.middleware),
    }) as unknown as AppStore;
    setupVariantListeners(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(serviceOfferActions.loaded({ smartId, hasDealSnapshot: true, hasSmartSnapshot: smartId !== null }));
    await store.dispatch(restoreSnapshot({ domain: DOMAIN, dealId: DEAL_ID }));
    await store.dispatch(fetchComplectVariants());
    const entryVariant = selectEntryAutoOpenVariantId(store.getState());
    if (entryVariant !== null) store.dispatch(complectVariantActions.autoOpenVariant(entryVariant));
    await settle();
    return store;
};

const goTo = async (store: AppStore, mode: 'deal' | 'smart') => {
    await store.dispatch(setServicePeriod(mode));
    await settle();
    expect(store.getState().serviceOffer).toMatchObject({ mode, error: null, switching: false });
};
/** Менеджер собрал на экране другой комплект. */
const edit = (store: AppStore, general: typeof BUH) =>
    store.dispatch(rowSetActions.restore({ general, alternative: [] }));
const save = async (store: AppStore) => {
    expect(await store.dispatch(saveSnapshot())).toBe(true);
    await settle();
};
const openVariant = async (store: AppStore, variantSmartId: number) => {
    const record = selectVariantRecords(store.getState()).find(item => item.variantSmartId === variantSmartId)!;
    expect(await store.dispatch(openComplectVariant(record))).toBe(true);
    await settle();
};

const mainOf = (rows: string | null | undefined) => parseSnapshotV2(rows)?.general.rows[0]?.refs.complectCode;
const variantsOf = (store: AppStore) => store.getState().complectVariant;
const complectOnScreen = (store: AppStore) => store.getState().rowSet.general.rows[0]?.refs.complectCode;
/** Варианты, как их видит открытый период: номер → комплект. */
const seenVariants = (store: AppStore) =>
    Object.fromEntries(selectVariantRecords(store.getState()).map(item => [item.variantSmartId, mainOf(item.rows)]));
const participantIds = (store: AppStore) => selectModeVariantParticipants(store.getState()).map(item => item.variantSmartId);
const stageOf = (store: AppStore, id: number) => selectVariantStageOf(store.getState())(id);
const savedPeriod = () => parseSnapshotV2(server.snapshots[SMART_ID]?.rows)?.documents?.periodVariants;
const savedBuilds = () =>
    Object.fromEntries((savedPeriod()?.builds ?? []).map(build => [build.variantSmartId, build.snapshot.general.rows[0]?.refs.complectCode]));
/** Вопрос перед открытием варианта; null — открывается сразу. */
const askToOpen = (store: AppStore, id: number) => {
    const record = selectVariantRecords(store.getState()).find(item => item.variantSmartId === id)!;
    return selectOpenVariantConfirm(store.getState(), record);
};
/** Стадию элемента смарта сменили в самом Битриксе. */
const setStageInBitrix = (id: number, suffix: string) => {
    server.items = server.items.map(item => (item.id === id ? { ...item, stageId: `DT1050_1:${suffix}` } : item));
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server = {
        snapshots: { '': snapshotRow(null, snapshotOf(BUH)), [SMART_ID]: snapshotRow(SMART_ID, snapshotOf(BUH, SMART_ID)) },
        variants: { [A]: snapshotOf(BUH), [B]: snapshotOf(PROF) },
        settings: { ...DEFAULT_COMPLECT_COMPOSITION, openVariantSmartId: A },
        items: [
            { id: A, title: 'Бухгалтер', stageId: 'DT1050_1:SUPPLY' },
            { id: B, title: 'Профессионал', stageId: 'DT1050_1:SUPPLY' },
        ],
        products: {},
    };
    mocks.find.mockImplementation(async ({ serviceSmartId }: { serviceSmartId?: number }) => {
        const row = server.snapshots[String(serviceSmartId ?? '')];
        return { found: Boolean(row), deal: row ?? null };
    });
    mocks.list.mockImplementation(async () => Object.values(server.snapshots));
    mocks.upsert.mockImplementation(async (dto: Partial<SnapshotUpsertDto>) => {
        server.snapshots[String(dto.serviceSmartId ?? '')] = dto;
    });
    mocks.variants.mockImplementation(async () => Object.keys(server.variants).map(id => variantRecord(Number(id))));
    mocks.settings.mockImplementation(async () => structuredClone(server.settings));
});

/** Действующий комплект на сервере и в Битриксе: слепок сделки, варианты, их товары и стадии, настройки. */
const runningComplect = () => structuredClone({ ...server, snapshots: server.snapshots[''] });

describe('вариант комплекта в следующем периоде', () => {
    it('правка открытого варианта уходит в слепок периода, действующий комплект прежний', async () => {
        const store = await open();
        expect(variantsOf(store).openVariantSmartId).toBe(A);
        const running = runningComplect();

        await goTo(store, 'smart');
        expect(variantsOf(store).openVariantSmartId).toBe(A);
        edit(store, UR);
        await save(store);

        expect(runningComplect()).toEqual(running);
        // вариант, который в периоде не открывали, записан с набором действующего комплекта
        expect(savedBuilds()).toEqual({ [A]: 'ur', [B]: 'professional' });
        expect(savedPeriod()).toMatchObject({
            composition: { openVariantSmartId: A },
            stages: [A, B].map(variantSmartId => ({ variantSmartId, stage: COMPLECT_VARIANT_STAGE.supply })),
            isComplete: true,
        });
        expect(savedPeriod()?.builds.map(build => build.productRows.length)).toEqual([UR.rows.length, PROF.rows.length]);
        expect(seenVariants(store)).toEqual({ [A]: 'ur', [B]: 'professional' });

        await goTo(store, 'deal');
        expect(complectOnScreen(store)).toBe('buh');
        expect(variantsOf(store).openVariantSmartId).toBe(A);
        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'professional' });
        await goTo(store, 'smart');
        expect(complectOnScreen(store)).toBe('ur');
        expect(variantsOf(store).openVariantSmartId).toBe(A);
    });

    it('открытый вариант и режим у каждого периода свои, и после нового входа тоже', async () => {
        const store = await open();
        const running = runningComplect();
        await goTo(store, 'smart');
        edit(store, UR);
        await openVariant(store, B);
        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));

        expect(runningComplect()).toEqual(running);
        // правки варианта, из которого ушли без сохранения, на сервере
        expect(savedBuilds()).toEqual({ [A]: 'ur', [B]: 'professional' });
        await goTo(store, 'deal');
        expect(variantsOf(store)).toMatchObject({
            openVariantSmartId: A,
            composition: { mode: COMPLECT_MODE.compare, openVariantSmartId: A },
        });
        expect(participantIds(store)).toEqual([A]);

        const reopened = await open();
        expect(variantsOf(reopened).openVariantSmartId).toBe(A);
        await goTo(reopened, 'smart');
        expect(variantsOf(reopened)).toMatchObject({
            openVariantSmartId: B,
            composition: { mode: COMPLECT_MODE.multi_contract, openVariantSmartId: B },
        });
        expect(participantIds(reopened)).toEqual([A, B]);
        await openVariant(reopened, A);
        expect(complectOnScreen(reopened)).toBe('ur');
    });

    it('правка в текущем периоде пишется в вариант, предложение на следующий не меняется', async () => {
        const store = await open();
        await goTo(store, 'smart');
        edit(store, UR);
        await save(store);
        const offered = structuredClone(server.snapshots[SMART_ID]);
        await goTo(store, 'deal');

        edit(store, PROF);
        await save(store);

        expect(mainOf(server.variants[A])).toBe('professional');
        expect(server.snapshots[SMART_ID]).toEqual(offered);
        // слепок самой сделки вариантов следующего периода не несёт
        expect(parseSnapshotV2(server.snapshots['']?.rows)?.documents?.periodVariants).toBeUndefined();
    });

    it('«Отклонить» на следующий период: в документах текущего вариант остаётся', async () => {
        server.settings = { ...DEFAULT_COMPLECT_COMPOSITION, mode: COMPLECT_MODE.multi_contract, openVariantSmartId: A };
        const store = await open();
        const running = runningComplect();
        await goTo(store, 'smart');
        expect(participantIds(store)).toEqual([A, B]);

        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));

        expect(participantIds(store)).toEqual([A]);
        expect(runningComplect()).toEqual(running);
        await goTo(store, 'deal');
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(participantIds(store)).toEqual([A, B]);

        const reopened = await open();
        await goTo(reopened, 'smart');
        expect(stageOf(reopened, B)).toBe(COMPLECT_VARIANT_STAGE.rejected);
        await reopened.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.draft));
        expect(participantIds(reopened)).toEqual([A, B]);
        expect(savedPeriod()?.stages).toEqual([
            { variantSmartId: A, stage: COMPLECT_VARIANT_STAGE.supply },
            { variantSmartId: B, stage: COMPLECT_VARIANT_STAGE.draft },
        ]);
    });

    it('«Новый вариант»: принадлежит следующему периоду, текущий его не видит', async () => {
        const store = await open();
        const running = runningComplect();
        await goTo(store, 'smart');
        edit(store, UR);

        expect(await store.dispatch(startNewVariant())).toEqual({ ok: true });
        // правки варианта, из которого ушли, уже на сервере
        expect(savedBuilds()).toEqual({ [A]: 'ur', [B]: 'professional' });
        edit(store, PROF);
        await save(store);

        expect(variantsOf(store).openVariantSmartId).toBe(CREATED);
        expect(savedPeriod()?.composition.openVariantSmartId).toBe(CREATED);
        expect(savedBuilds()).toEqual({ [A]: 'ur', [B]: 'professional', [CREATED]: 'professional' });
        expect(parseSnapshotV2(server.variants[CREATED])?.serviceSmartId).toBe(SMART_ID);
        expect(server.variants).toMatchObject(running.variants);
        expect(server.settings).toEqual(running.settings);

        // дальше он живёт как вариант обычной сделки: запись и товары идут за правками
        edit(store, BUH);
        await save(store);
        expect(mainOf(server.variants[CREATED])).toBe('buh');
        expect(server.products[CREATED]).toHaveLength(BUH.rows.length);

        await goTo(store, 'deal');
        expect(Object.keys(seenVariants(store)).map(Number)).toEqual([A, B]);
        await save(store);
        expect(Object.keys(server.variants)).toHaveLength(3);
        const reopened = await open();
        expect(variantsOf(reopened).openVariantSmartId).toBe(A);
        expect(Object.keys(seenVariants(reopened)).map(Number)).toEqual([A, B]);
        await goTo(reopened, 'smart');
        expect(variantsOf(reopened).openVariantSmartId).toBe(CREATED);
    });

    it('удалить можно вариант самого следующего периода, действующий — только в текущем', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await store.dispatch(createComplectVariant('Копия'));
        await settle();
        await openVariant(store, A);
        const blockerOf = (id: number) => selectVariantDeleteBlocker(store.getState())(id);

        expect(blockerOf(A)).toBe('Сначала закройте вариант');
        expect(blockerOf(B)).toContain('есть и в текущем периоде');
        expect(await store.dispatch(deleteComplectVariant(B))).toEqual({ status: 'blocked', message: blockerOf(B) });
        expect(blockerOf(CREATED)).toBeNull();
        expect(await store.dispatch(deleteComplectVariant(CREATED))).toEqual({ status: 'deleted' });

        expect(Object.keys(server.variants).map(Number)).toEqual([A, B]);
        await save(store);
        expect(Object.keys(savedBuilds()).map(Number)).toEqual([A, B]);
        await goTo(store, 'deal');
        expect(blockerOf(B)).toBeNull();
    });

    it('список перечитан (⟳): открытый вариант, режим и наборы следующего периода на месте', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await openVariant(store, B);
        edit(store, UR);
        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.single_contract }));
        await save(store);

        await store.dispatch(fetchComplectVariants());

        expect(variantsOf(store)).toMatchObject({
            openVariantSmartId: B,
            composition: { mode: COMPLECT_MODE.single_contract, openVariantSmartId: B },
        });
        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'ur' });
        await goTo(store, 'deal');
        expect(variantsOf(store)).toMatchObject({ openVariantSmartId: A, composition: { mode: COMPLECT_MODE.compare } });
    });

    it('вариант удалили, пока его помнил слепок периода: указателя и набора нет', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await openVariant(store, B);
        delete server.variants[B];
        server.items.pop();

        const reopened = await open();
        await goTo(reopened, 'smart');

        expect(variantsOf(reopened).openVariantSmartId).toBeNull();
        expect(seenVariants(reopened)).toEqual({ [A]: 'buh' });
    });

    it('слепок периода не записался: режим и стадия прежние, причина на экране', async () => {
        const store = await open();
        await goTo(store, 'smart');
        mocks.upsert.mockRejectedValue(new Error('нет связи'));

        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));
        expect(variantsOf(store)).toMatchObject({ composition: { mode: COMPLECT_MODE.compare }, error: 'нет связи' });
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));

        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(variantsOf(store)).toMatchObject({ error: 'нет связи', isBusy: false });
    });
});

describe('следующий период сохранён: дальше он от текущего не зависит', () => {
    /** Следующий период записан с режимом «все варианты», открывали в нём только A. */
    const openWithSavedPeriod = async () => {
        const store = await open();
        await goTo(store, 'smart');
        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));
        await save(store);
        await goTo(store, 'deal');
        return store;
    };

    it('вариант поправили в текущем: в следующем прежний набор', async () => {
        const store = await openWithSavedPeriod();
        await openVariant(store, B);
        edit(store, UR);
        await save(store);
        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'ur' });

        await goTo(store, 'smart');
        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'professional' });
        // и после нового входа, и после ещё одного сохранения
        const reopened = await open();
        await goTo(reopened, 'smart');
        await save(reopened);
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
    });

    it('вариант отклонили в текущем: из документов следующего он не выпал', async () => {
        const store = await openWithSavedPeriod();
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        await settle();
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.rejected);

        await goTo(store, 'smart');
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(participantIds(store)).toEqual([A, B]);
    });

    it('по варианту сделали КП или договор: стадия элемента видна и в следующем периоде', async () => {
        const store = await openWithSavedPeriod();
        server.items = server.items.map(item => ({ ...item, stageId: 'DT1050_1:APPROVAL' }));
        await store.dispatch(fetchComplectVariants());

        await goTo(store, 'smart');
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.approval);
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.rejected);
    });

    it('вариант завели в текущем: в следующем его нет', async () => {
        const store = await openWithSavedPeriod();
        await store.dispatch(createComplectVariant('Копия'));
        await settle();
        expect(Object.keys(seenVariants(store)).map(Number)).toEqual([A, B, CREATED]);

        await goTo(store, 'smart');
        expect(Object.keys(seenVariants(store)).map(Number)).toEqual([A, B]);
        expect(participantIds(store)).toEqual([A, B]);
        await save(store);
        expect(Object.keys(savedBuilds()).map(Number)).toEqual([A, B]);
    });

    it('стадии при записи ещё грузились: их допишет следующее сохранение', async () => {
        const store = await open();
        await goTo(store, 'smart');
        store.dispatch(complectVariantActions.loading());
        store.dispatch(complectVariantActions.loaded({ records: [variantRecord(A), variantRecord(B)], composition: server.settings }));
        await save(store);
        expect(savedPeriod()).toMatchObject({ stages: [], isComplete: true });

        store.dispatch(complectVariantActions.itemsLoaded(server.items));
        await save(store);
        expect(savedPeriod()?.stages.map(entry => entry.variantSmartId)).toEqual([A, B]);
    });

    it('элемента варианта в списке нет (удалён или нет прав): о его стадии период молчит', async () => {
        server.items = server.items.filter(item => item.id !== B);
        const store = await open();
        await goTo(store, 'smart');
        await save(store);
        expect(savedPeriod()?.stages.map(entry => entry.variantSmartId)).toEqual([A]);
        // набор варианта в слепке есть, отказ менеджера тоже запомнится
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        expect(savedPeriod()?.stages).toContainEqual({ variantSmartId: B, stage: COMPLECT_VARIANT_STAGE.rejected });
    });

    it('начат новый вариант, сборка пуста: решение по другому варианту не записать, причина на экране', async () => {
        const store = await openWithSavedPeriod();
        await goTo(store, 'smart');
        expect(await store.dispatch(startNewVariant())).toEqual({ ok: true });
        // второе нажатие ничего не ломает и ошибки не показывает
        expect(await store.dispatch(startNewVariant())).toEqual({ ok: true });
        expect(variantsOf(store).error).toBeNull();
        const before = structuredClone(savedPeriod());

        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));

        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(variantsOf(store).error).toContain('Сначала соберите комплект');
        expect(savedPeriod()).toEqual(before);
    });

    it('в другом окне правят текущий период, список перечитан: наборы и список следующего прежние', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await save(store);
        server.variants[B] = snapshotOf(UR);
        server.variants[CREATED] = snapshotOf(UR);
        server.items.push({ id: CREATED, title: 'Из другого окна', stageId: 'DT1050_1:DRAFT' });
        await store.dispatch(fetchComplectVariants());

        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'professional' });
        await save(store);
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
    });

    it('вариант отклонили, пока шло сохранение: отказ не потерялся', async () => {
        const store = await open();
        await goTo(store, 'smart');
        let release: () => void = () => undefined;
        mocks.upsert.mockImplementationOnce(async (dto: Partial<SnapshotUpsertDto>) => {
            await new Promise<void>(resolve => (release = resolve));
            server.snapshots[String(dto.serviceSmartId ?? '')] = dto;
        });
        const saving = store.dispatch(saveSnapshot());
        await settle();
        const rejecting = store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        release();
        await Promise.all([saving, rejecting]);

        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.rejected);
        expect(savedPeriod()?.stages).toContainEqual({ variantSmartId: B, stage: COMPLECT_VARIANT_STAGE.rejected });
    });

    it('решение не записалось, пока шло сохранение: стадии остальных от текущего не зависят', async () => {
        const store = await open();
        await goTo(store, 'smart');
        let release: () => void = () => undefined;
        mocks.upsert
            .mockImplementationOnce(async (dto: Partial<SnapshotUpsertDto>) => {
                await new Promise<void>(resolve => (release = resolve));
                server.snapshots[String(dto.serviceSmartId ?? '')] = dto;
            })
            .mockRejectedValueOnce(new Error('нет связи'));
        const saving = store.dispatch(saveSnapshot());
        await settle();
        const rejecting = store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        await settle();
        release();
        await Promise.all([saving, rejecting]);
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(variantsOf(store).error).toContain('нет связи');

        setStageInBitrix(A, 'REJECTED');
        await store.dispatch(fetchComplectVariants());
        await save(store);
        expect(stageOf(store, A)).toBe(COMPLECT_VARIANT_STAGE.supply);
        expect(savedPeriod()?.stages).toContainEqual({ variantSmartId: A, stage: COMPLECT_VARIANT_STAGE.supply });
    });

    it('«Не состоялся» период не запоминает: вариант вернули в Битриксе, и он снова в работе', async () => {
        setStageInBitrix(B, 'FAILED');
        const store = await open();
        await goTo(store, 'smart');
        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));
        expect(participantIds(store)).toEqual([A]);
        expect(savedPeriod()?.stages.map(entry => entry.variantSmartId)).toEqual([A]);

        setStageInBitrix(B, 'SUPPLY');
        await store.dispatch(fetchComplectVariants());
        expect(participantIds(store)).toEqual([A, B]);
    });
});

describe('вариант не открыт: чья сборка на экране, неизвестно', () => {
    it('сборка отклонённого варианта не становится набором другого', async () => {
        setStageInBitrix(A, 'REJECTED');
        const store = await open();
        expect(variantsOf(store).openVariantSmartId).toBeNull();
        expect(complectOnScreen(store)).toBe('buh');

        await goTo(store, 'smart');
        await save(store);

        expect(savedPeriod()?.composition.openVariantSmartId).toBeNull();
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
    });

    it('открытый вариант отклонили и закрыли в этом же сеансе: у остальных свои наборы', async () => {
        const store = await open();
        await store.dispatch(setComplectVariantStage(A, COMPLECT_VARIANT_STAGE.rejected));
        await settle();
        expect(await store.dispatch(closeComplectVariant())).toBe(true);
        await goTo(store, 'smart');
        await save(store);

        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
    });

    it('подсказка «открывали в прошлый раз» вариант за менеджера не выбирает', async () => {
        delete server.snapshots[SMART_ID];
        server.snapshots[''] = snapshotRow(null, snapshotOf(UR));
        const store = await open();
        expect(variantsOf(store)).toMatchObject({ openVariantSmartId: null, lastOpenVariantSmartId: A });

        await goTo(store, 'smart');
        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await save(store);

        expect(complectOnScreen(store)).toBe('ur');
        expect(savedPeriod()?.composition.openVariantSmartId).toBeNull();
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional' });
    });

    it.each(['сборка сделки другая', 'вариант закрыли и собрали другое'])(
        'единственный вариант, %s: его набор на месте',
        async reason => {
            delete server.snapshots[SMART_ID];
            server.variants = { [A]: snapshotOf(BUH) };
            server.items = server.items.slice(0, 1);
            const isClosedByManager = reason.startsWith('вариант закрыли');
            if (!isClosedByManager) server.snapshots[''] = snapshotRow(null, snapshotOf(UR));
            const store = await open();
            if (isClosedByManager) {
                expect(await store.dispatch(closeComplectVariant())).toBe(true);
                edit(store, UR);
                await save(store);
            }
            expect(variantsOf(store).openVariantSmartId).toBeNull();

            await goTo(store, 'smart');
            store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
            await save(store);

            expect(savedPeriod()?.composition.openVariantSmartId).toBeNull();
            expect(savedBuilds()).toEqual({ [A]: 'buh' });
            expect(mainOf(server.snapshots[SMART_ID]?.rows)).toBe('ur');
        },
    );

    it('открывают вариант поверх сборки следующего периода, которой нет ни в одном варианте: сначала вопрос', async () => {
        server.snapshots[''] = snapshotRow(null, snapshotOf(UR));
        const store = await open();
        // в текущем периоде об этом спрашивает его собственное окно
        expect(askToOpen(store, B)).toBeNull();

        await goTo(store, 'smart');
        expect(variantsOf(store).openVariantSmartId).toBeNull();
        // на экране набор варианта «Бухгалтер»: терять нечего, какой ни открой
        expect(complectOnScreen(store)).toBe('buh');
        expect([askToOpen(store, A), askToOpen(store, B)]).toEqual([null, null]);

        edit(store, UR);
        expect(askToOpen(store, A)?.title).toBe('Открыть вариант «Бухгалтер»?');
        expect(askToOpen(store, B)?.title).toBe('Открыть вариант «Профессионал»?');

        await openVariant(store, B);
        expect(askToOpen(store, A)).toBeNull();
    });

    it('вариант следующего периода закрыли: его набор на месте, другой открывается без вопроса', async () => {
        const store = await open();
        await goTo(store, 'smart');
        edit(store, UR);
        expect(await store.dispatch(closeComplectVariant())).toBe(true);
        await settle();

        expect(variantsOf(store).openVariantSmartId).toBeNull();
        expect(complectOnScreen(store)).toBe('ur');
        expect(seenVariants(store)).toEqual({ [A]: 'ur', [B]: 'professional' });
        expect(askToOpen(store, B)).toBeNull();
    });
});

describe('список вариантов не загрузился', () => {
    it('вариант завели, а список не перечитался: остальные в слепке периода на месте', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await save(store);
        mocks.variants.mockRejectedValueOnce(new Error('нет связи'));

        await store.dispatch(createComplectVariant('Копия'));
        await settle();

        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'professional', [CREATED]: 'buh' });
        expect(savedPeriod()).toMatchObject({
            stages: [A, B].map(variantSmartId => ({ variantSmartId, stage: COMPLECT_VARIANT_STAGE.supply })),
            isComplete: true,
        });
    });

    it('записанное следующим периодом уходит обратно в его слепок целым', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        const before = structuredClone(savedPeriod());
        mocks.variants.mockRejectedValue(new Error('нет связи'));

        const reopened = await open();
        await goTo(reopened, 'smart');
        await save(reopened);

        expect(savedPeriod()).toEqual(before);
    });

    it('не пришёл только список: период продолжает режим сделки, а наборов и стадий у него пока нет', async () => {
        server.settings = { ...DEFAULT_COMPLECT_COMPOSITION, mode: COMPLECT_MODE.multi_contract, openVariantSmartId: A };
        mocks.variants.mockRejectedValue(new Error('нет связи'));
        const store = await open();
        await goTo(store, 'smart');

        expect(selectVariantsUnknownNote(store.getState())).toBeNull();
        await save(store);
        expect(savedPeriod()).toEqual({
            composition: { ...server.settings, openVariantSmartId: null },
            builds: [],
            stages: [],
        });
    });

    it('не пришли и настройки сделки: режим неизвестен, как и в текущем', async () => {
        mocks.variants.mockRejectedValue(new Error('нет связи'));
        mocks.settings.mockRejectedValue(new Error('нет связи'));
        const store = await open();
        await goTo(store, 'smart');

        expect(selectVariantsUnknownNote(store.getState())).not.toBeNull();
        await save(store);
        expect(savedPeriod()).toBeUndefined();
    });
});

describe('элемента следующего периода ещё нет', () => {
    beforeEach(() => {
        delete server.snapshots[SMART_ID];
    });

    it('выбор и правки ждут в сторе, на сервер уходят с первым сохранением', async () => {
        const store = await open();
        const before = structuredClone(server);
        await goTo(store, 'smart');
        await openVariant(store, B);
        edit(store, UR);
        await store.dispatch(setComplectVariantStage(A, COMPLECT_VARIANT_STAGE.rejected));
        await store.dispatch(createComplectVariant('Копия'));
        expect(variantsOf(store).error).toContain('Сначала сохраните сделку');

        await goTo(store, 'deal');
        expect(variantsOf(store)).toMatchObject({ openVariantSmartId: A });
        expect(stageOf(store, A)).toBe(COMPLECT_VARIANT_STAGE.supply);
        await goTo(store, 'smart');
        expect(variantsOf(store)).toMatchObject({ openVariantSmartId: B });
        expect(complectOnScreen(store)).toBe('ur');
        expect(stageOf(store, A)).toBe(COMPLECT_VARIANT_STAGE.rejected);
        expect(server).toEqual(before);

        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await save(store);
        expect(savedPeriod()).toMatchObject({
            composition: { openVariantSmartId: B },
            stages: [
                { variantSmartId: A, stage: COMPLECT_VARIANT_STAGE.rejected },
                { variantSmartId: B, stage: COMPLECT_VARIANT_STAGE.supply },
            ],
        });
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'ur' });
        expect({ ...server, snapshots: server.snapshots[''] }).toEqual({ ...before, snapshots: before.snapshots[''] });
    });

    it('заглянули и вернулись: правки и новый вариант действующего комплекта в следующем видны', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await goTo(store, 'deal');
        await openVariant(store, B);
        edit(store, UR);
        await save(store);
        await store.dispatch(createComplectVariant('Копия'));
        await settle();

        await goTo(store, 'smart');
        expect(seenVariants(store)).toEqual({ [A]: 'buh', [B]: 'ur', [CREATED]: 'ur' });
    });

    it('«Новый вариант» просит сначала сохранить сделку: сборка и наборы периода целы', async () => {
        const store = await open();
        await goTo(store, 'smart');
        edit(store, UR);
        await openVariant(store, B);

        const refusal = await store.dispatch(startNewVariant());
        expect(refusal).toMatchObject({ ok: false, message: expect.stringContaining('Сначала сохраните сделку') });
        expect(complectOnScreen(store)).toBe('professional');

        await goTo(store, 'deal');
        await goTo(store, 'smart');
        expect(variantsOf(store).openVariantSmartId).toBe(B);
        expect(seenVariants(store)).toEqual({ [A]: 'ur', [B]: 'professional' });
    });

    it('новый вариант начат в текущем, сборка пуста: решение по вариантам не принимается, причина на экране', async () => {
        const store = await open();
        expect(await store.dispatch(startNewVariant())).toEqual({ ok: true });
        await goTo(store, 'smart');

        await store.dispatch(saveComplectComposition({ mode: COMPLECT_MODE.multi_contract }));
        expect(variantsOf(store)).toMatchObject({
            composition: { mode: COMPLECT_MODE.compare },
            error: expect.stringContaining('Сначала соберите комплект'),
        });
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.supply);

        // вариант открыли, сборка есть: решение ждёт первого сохранения
        await openVariant(store, A);
        await store.dispatch(setComplectVariantStage(B, COMPLECT_VARIANT_STAGE.rejected));
        expect(stageOf(store, B)).toBe(COMPLECT_VARIANT_STAGE.rejected);
        expect(variantsOf(store).error).toBeNull();
    });

    it('открыли другую сделку: от следующего периода прежней ничего не остаётся', async () => {
        const store = await open();
        await goTo(store, 'smart');
        await openVariant(store, B);

        store.dispatch(serviceOfferActions.reset());

        expect(variantsOf(store)).toMatchObject({ nextPeriod: null, openVariantSmartId: A });
    });
});

describe('записи прежнего конструктора', () => {
    it('слепок периода без вариантов: период продолжает открытый вариант', async () => {
        server.snapshots[SMART_ID] = snapshotRow(SMART_ID, snapshotOf(UR, SMART_ID));
        const store = await open();
        await goTo(store, 'smart');

        expect(variantsOf(store).openVariantSmartId).toBe(A);
        expect(complectOnScreen(store)).toBe('ur');
        await save(store);
        expect(savedBuilds()).toEqual({ [A]: 'ur', [B]: 'professional' });
        expect(mainOf(server.variants[A])).toBe('buh');
    });

    it('на следующий период открывали другой вариант: он и открыт, набор действующего на месте', async () => {
        server.variants = { [A]: snapshotOf(BUH), [B]: snapshotOf(UR, SMART_ID) };
        server.snapshots[SMART_ID] = snapshotRow(SMART_ID, snapshotOf(UR, SMART_ID));
        server.settings = { ...DEFAULT_COMPLECT_COMPOSITION, openVariantSmartId: B };
        const store = await open();
        expect(variantsOf(store).openVariantSmartId).toBe(A);

        await goTo(store, 'smart');
        expect(variantsOf(store).openVariantSmartId).toBe(B);
        await save(store);

        expect(savedPeriod()?.composition.openVariantSmartId).toBe(B);
        expect(savedBuilds()).toEqual({ [A]: 'buh', [B]: 'ur' });
        await goTo(store, 'deal');
        expect(variantsOf(store).openVariantSmartId).toBe(A);
        expect(seenVariants(store)).toEqual({ [A]: 'buh' });
    });

    it('в записи варианта неполная строка: период сохраняется без её набора', async () => {
        const broken = JSON.parse(snapshotOf(PROF)) as SnapshotV2;
        const [row] = broken.general.rows;
        server.variants[B] = JSON.stringify({ ...broken, general: { ...broken.general, rows: [{ ...row, names: undefined }] } });
        const store = await open();
        await goTo(store, 'smart');
        edit(store, UR);
        await save(store);

        expect(savedBuilds()).toEqual({ [A]: 'ur' });
        // список неполный: вариант без набора новая сделка возьмёт из его записи
        expect(savedPeriod()?.isComplete).toBeUndefined();
    });

    it('в записи варианта сборка следующего периода: текущий её не открывает и второй вариант не заводит', async () => {
        server.snapshots[SMART_ID] = snapshotRow(SMART_ID, snapshotOf(UR, SMART_ID));
        server.variants = { [A]: snapshotOf(UR, SMART_ID) };
        server.items = server.items.slice(0, 1);
        const store = await open();

        expect(variantsOf(store).openVariantSmartId).toBeNull();
        expect(seenVariants(store)).toEqual({});
        expect(complectOnScreen(store)).toBe('buh');
        await save(store);
        expect(Object.keys(server.variants).map(Number)).toEqual([A]);

        await goTo(store, 'smart');
        expect(seenVariants(store)).toEqual({ [A]: 'ur' });
        expect(variantsOf(store).openVariantSmartId).toBe(A);
    });

    it('в записи варианта одна сборка следующего периода, в его слепке другая: запись не заменена', async () => {
        server.variants = { [A]: snapshotOf(UR, SMART_ID) };
        server.items = server.items.slice(0, 1);
        const store = await open();
        await goTo(store, 'smart');

        expect(variantsOf(store).openVariantSmartId).toBeNull();
        expect(complectOnScreen(store)).toBe('buh');
        await save(store);
        expect(savedBuilds()).toEqual({ [A]: 'ur' });
        expect(mainOf(server.variants[A])).toBe('ur');
    });
});

describe('варианты и переключение периода', () => {
    it('список ещё грузится: период просит подождать, потом открывается с нужным вариантом', async () => {
        const store = await open();
        let release: () => void = () => undefined;
        mocks.variants.mockImplementationOnce(async () => {
            await new Promise<void>(resolve => (release = resolve));
            return [variantRecord(A), variantRecord(B)];
        });
        const loading = store.dispatch(fetchComplectVariants());

        await store.dispatch(setServicePeriod('smart'));
        expect(store.getState().serviceOffer).toMatchObject({ mode: 'deal', switching: false });
        expect(store.getState().serviceOffer.error).toContain('Варианты ещё загружаются');

        release();
        await loading;
        await goTo(store, 'smart');
        expect(variantsOf(store).openVariantSmartId).toBe(A);
    });
});
