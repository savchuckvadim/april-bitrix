import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import oldInit from '../../catalog/lib/__fixtures__/oldinit.json';
import { appReducer, appActions } from '@/modules/app/model/AppSlice';
import type { InitApp } from '@/modules/app/model/AppSlice';
import {
    catalogActions,
    catalogFromOldInit,
    catalogReducer,
} from '@/modules/entities/catalog';
import { defaultComposition } from '@/modules/entities/composition';
import {
    buildGarantRow,
    rowSetActions,
    rowSetReducer,
    setupRowSetSyncListener,
} from '@/modules/entities/row-set';
import { setupSupplyReportListeners } from '@/modules/app/model/listeners/supply-report.listener';
import { complectVariantReducer } from '../../complect-variant/model/ComplectVariantSlice';
import { snapshotReducer } from '../model/SnapshotSlice';
import { contractDocumentReducer } from '../../contract-document/model/ContractDocumentSlice';
import { serviceOfferReducer } from '../../service-offer/model/ServiceOfferSlice';
import { offerPdfReducer } from '../../offer-pdf/model/OfferPdfSlice';
import { portalReducer } from '../../portal/model/PortalSlice';
import { documentProvidertAC, documentProviderReducer } from '../../provider/model/DocumentProviderSlice';
import type { Provider } from '../../provider/model/dto';
import { supplyReportActions, supplyReportReducer } from '../../supply-report-document/model/SupplyReportSlice';
import {
    buildCurrentSnapshotV2,
    restoreSnapshot,
    restoreSnapshotRecord,
    saveSnapshot,
} from '../model/SnapshotThunk';
import { SnapshotHelper } from './api/snapshot-helper';
import { isSnapshotV2, type SnapshotV2 } from '../model/types';
import type { V1Record } from './v1/types';

/**
 * Round-trip сохранения: состояние → saveSnapshot (v2 в колонке rows) →
 * restoreSnapshot той же записи → строки и цены идентичны.
 */

const catalog = catalogFromOldInit(oldInit);

const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            catalog: catalogReducer,
            rowSet: rowSetReducer,
            snapshot: snapshotReducer,
            serviceOffer: serviceOfferReducer,
            offerPdf: offerPdfReducer,
            documentProvider: documentProviderReducer,
            portal: portalReducer,
            supplyReport: supplyReportReducer,
            contractDocument: contractDocumentReducer,
            complectVariant: complectVariantReducer,
        }),
        middleware: getDefault =>
            getDefault().concat(listenerMiddleware.middleware),
    });
    setupRowSetSyncListener(listenerMiddleware as ListenerMiddlewareInstance);
    // черновик блока «Поставка» из слепка забирает слушатель оболочки
    setupSupplyReportListeners(listenerMiddleware as ListenerMiddlewareInstance);
    store.dispatch(catalogActions.setCatalog(catalog));
    store.dispatch(
        appActions.setAppData({
            domain: 'gsr.bitrix24.ru',
            user: { ID: 447 },
            deal: null,
            company: null,
            dealId: 129487,
        } as unknown as InitApp),
    );
    store.dispatch(
        rowSetActions.setContext({ regionCode: 'stv', withTax: false }),
    );
    return store;
};

const buildMain = (store: ReturnType<typeof makeStore>) => {
    const complect = catalog.complects.byCode['buh']!;
    const row = buildGarantRow({
        catalog,
        regionCode: 'stv',
        withTax: false,
        key: 'general_main',
        setId: 'general',
        role: 'main',
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'abonYear',
        composition: defaultComposition(complect),
    })!;
    store.dispatch(rowSetActions.upsertRow(row));
};

describe('save-флоу слепка v2', () => {
    let savedSnapshot: SnapshotV2 | null = null;

    beforeEach(() => {
        savedSnapshot = null;
        vi.restoreAllMocks();
        vi.spyOn(
            SnapshotHelper.prototype,
            'saveSnapshot',
        ).mockImplementation(async snapshot => {
            savedSnapshot = snapshot;
        });
        // restore в тесте идёт через fallbackRecord, сеть не нужна
        vi.spyOn(SnapshotHelper.prototype, 'getSnapshot').mockRejectedValue(
            new Error('offline'),
        );
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    it('сохраняет v2 и восстанавливает без потерь', async () => {
        const store = makeStore();
        buildMain(store);
        const before = store.getState().rowSet.general;

        const ok = await store.dispatch(saveSnapshot() as never);
        expect(ok).toBe(true);
        expect(store.getState().snapshot.saveStatus).toBe('saved');
        expect(savedSnapshot).not.toBeNull();
        expect(isSnapshotV2(savedSnapshot)).toBe(true);
        expect(savedSnapshot!.dealId).toBe(129487);
        expect(savedSnapshot!.regionCode).toBe('stv');
        expect(savedSnapshot!.contractCode).toBe('abonYear');
        // поставщик не загружен — полей поставщика в слепке нет
        expect('providerId' in savedSnapshot!).toBe(false);

        // Восстановление в чистый стор из записи, как её вернул бы бэк
        const record: V1Record = {
            dealId: 129487,
            domain: 'gsr.bitrix24.ru',
            rows: JSON.stringify(savedSnapshot),
        };
        const fresh = makeStore();
        await fresh.dispatch(
            restoreSnapshot({
                domain: 'gsr.bitrix24.ru',
                dealId: 129487,
                fallbackRecord: record,
            }) as never,
        );
        const after = fresh.getState().rowSet.general;
        expect(fresh.getState().snapshot.status).toBe('restored');
        expect(after.rows).toEqual(before.rows);
    });

    it('выбранный поставщик пишется в слепок и подсказывает поставщика при входе', async () => {
        const store = makeStore();
        const provider = { id: '12', name: 'Гарант-Сервис Иркутск', withTax: false } as Provider;
        store.dispatch(documentProvidertAC.setFetched({ providers: [provider], currentId: provider.id }));
        buildMain(store);

        expect(await store.dispatch(saveSnapshot() as never)).toBe(true);
        expect(savedSnapshot).toMatchObject({ providerId: '12', providerName: 'Гарант-Сервис Иркутск' });

        const fresh = makeStore();
        await fresh.dispatch(
            restoreSnapshot({
                domain: 'gsr.bitrix24.ru',
                dealId: 129487,
                fallbackRecord: { dealId: 129487, domain: 'gsr.bitrix24.ru', rows: JSON.stringify(savedSnapshot) },
            }) as never,
        );
        expect(fresh.getState().snapshot.provider).toEqual({ id: '12', name: 'Гарант-Сервис Иркутск' });
    });

    it('черновик блока «Поставка» уходит только в слепок сделки и возвращается при открытии', async () => {
        const store = makeStore();
        buildMain(store);
        const draft = { invoice_number: '№ 1012-5922 от 23.12.2026', is_invoice_done: { code: 'yes' } };
        store.dispatch(supplyReportActions.setDraft(draft));

        expect(await store.dispatch(saveSnapshot() as never)).toBe(true);
        expect(savedSnapshot!.documents).toEqual({ supplyReport: draft });
        // запись варианта собирается тем же сборщиком, но без черновиков
        expect(buildCurrentSnapshotV2(store.getState() as never)).not.toHaveProperty('documents');

        // сделку открыли заново: слушатель кладёт черновик в блок «Поставка»
        const fresh = makeStore();
        await fresh.dispatch(
            restoreSnapshot({
                domain: 'gsr.bitrix24.ru',
                dealId: 129487,
                fallbackRecord: { dealId: 129487, domain: 'gsr.bitrix24.ru', rows: JSON.stringify(savedSnapshot) },
            }) as never,
        );
        expect(fresh.getState().snapshot.status).toBe('restored');
        expect(fresh.getState().supplyReport.draft).toEqual(draft);
        expect(fresh.getState().supplyReport.touched).toEqual(['invoice_number', 'is_invoice_done']);
    });

    it('вариант черновик сделки не трогает, период без черновика начинает с пустого', async () => {
        const store = makeStore();
        buildMain(store);
        expect(await store.dispatch(saveSnapshot() as never)).toBe(true);
        const withoutDrafts: V1Record = {
            dealId: 129487,
            domain: 'gsr.bitrix24.ru',
            rows: JSON.stringify(savedSnapshot),
        };
        const draft = { invoice_number: '№ 5' };
        store.dispatch(supplyReportActions.draftRestored(draft));

        // запись варианта комплекта
        await store.dispatch(restoreSnapshotRecord(withoutDrafts) as never);
        expect(store.getState().supplyReport.draft).toEqual(draft);

        // запись другого периода сервисного отдела, в которой черновика нет
        await store.dispatch(restoreSnapshotRecord(withoutDrafts, { withDocuments: true }) as never);
        expect(store.getState().supplyReport.draft).toEqual({});
    });

    it('пустой черновик в слепок не пишется', async () => {
        const store = makeStore();
        buildMain(store);

        expect(await store.dispatch(saveSnapshot() as never)).toBe(true);
        expect(savedSnapshot).not.toHaveProperty('documents');
    });

    it('без строк — saveFailed, POST не уходит', async () => {
        const store = makeStore();
        const ok = await store.dispatch(saveSnapshot() as never);
        expect(ok).toBe(false);
        expect(store.getState().snapshot.saveStatus).toBe('error');
        expect(savedSnapshot).toBeNull();
    });
});
