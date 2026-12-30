import { describe, expect, it } from 'vitest';
import { configureStore, createListenerMiddleware, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { contractDocumentActions, contractDocumentReducer } from '@/modules/entities/contract-document';
import { portalReducer } from '@/modules/entities/portal/model/PortalSlice';
import { supplyReportActions, supplyReportReducer } from '@/modules/entities/supply-report-document';
import {
    COMPANY_FIELD_KEY,
    DEAL_FIELD_KEY,
    ITEM_BITRIX_ID,
    loadDeal,
    loadPortal,
    makePortal,
} from '@/modules/features/client-type-prompt/lib/__fixtures__/prompt-store';
import { setupClientTypeChangeListener } from '../start-store-listeners';

/**
 * Смена типа клиента: готовые договор и отчёт о поставке напечатаны для
 * прежнего типа и сбрасываются, как при смене поставщика менеджером.
 */

const makeStore = (): AppStore => {
    const listenerMiddleware = createListenerMiddleware();
    setupClientTypeChangeListener(listenerMiddleware as ListenerMiddlewareInstance);
    const store = configureStore({
        reducer: {
            app: appReducer,
            portal: portalReducer,
            contractDocument: contractDocumentReducer,
            supplyReport: supplyReportReducer,
        },
        middleware: getDefault => getDefault().concat(listenerMiddleware.middleware),
    });
    return store as unknown as AppStore;
};

/** Сделка с типом «ИП» у компании, портал загружен, оба документа выданы. */
const withIssuedDocuments = (): AppStore => {
    const store = makeStore();
    loadDeal(store, { company: { [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID.ip } });
    loadPortal(store, makePortal());
    store.dispatch(contractDocumentActions.generateDone({ link: 'https://disk/contract', documentName: 'Договор', savedToDisk: true }));
    store.dispatch(supplyReportActions.generateDone({ link: 'https://disk/supply', rpaId: null, printedInvoiceNumber: '' }));
    return store;
};

const statuses = (store: AppStore) => {
    const state = store.getState();
    return [state.contractDocument.generate.status, state.supplyReport.generate.status];
};

describe('смена типа клиента → договор и отчёт о поставке устарели', () => {
    it('тип в компании сменили (ИП → физлицо): оба результата сброшены', () => {
        const store = withIssuedDocuments();
        expect(statuses(store)).toEqual(['done', 'done']);

        store.dispatch(appActions.patchCompany({ [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID.fiz }));

        expect(statuses(store)).toEqual(['idle', 'idle']);
    });

    it('спецификация договора собрана для прежнего типа: её нужно запросить заново', () => {
        const store = withIssuedDocuments();
        store.dispatch(contractDocumentActions.formLoaded({ contractForm: [], specification: [] }));

        store.dispatch(appActions.patchCompany({ [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID.fiz }));

        expect(store.getState().contractDocument).toMatchObject({ formStatus: 'idle', formRevision: 1 });
    });

    it('ошибка формирования тоже сбрасывается: она относилась к прежнему типу', () => {
        const store = withIssuedDocuments();
        store.dispatch(contractDocumentActions.generateFailed('нет реквизитов'));

        store.dispatch(appActions.patchCompany({ [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID.commerc }));

        expect(statuses(store)).toEqual(['idle', 'idle']);
    });

    it('правка другого поля компании — тип прежний, документы на месте', () => {
        const store = withIssuedDocuments();

        store.dispatch(appActions.patchCompany({ TITLE: 'ООО Ромашка-2' }));

        expect(statuses(store)).toEqual(['done', 'done']);
    });

    it('тот же тип записан повторно — смены нет', () => {
        const store = withIssuedDocuments();

        store.dispatch(appActions.patchCompany({ [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID.ip }));

        expect(statuses(store)).toEqual(['done', 'done']);
    });

    it('тип у сделки при пустой компании сменился — тоже устарели', () => {
        const store = makeStore();
        loadDeal(store, { deal: { [DEAL_FIELD_KEY]: ITEM_BITRIX_ID.ip } });
        loadPortal(store, makePortal());
        store.dispatch(contractDocumentActions.generateDone({ link: 'https://disk/contract', documentName: 'Договор', savedToDisk: true }));

        store.dispatch(appActions.patchDeal({ [DEAL_FIELD_KEY]: ITEM_BITRIX_ID.fiz }));

        expect(store.getState().contractDocument.generate.status).toBe('idle');
    });
});
