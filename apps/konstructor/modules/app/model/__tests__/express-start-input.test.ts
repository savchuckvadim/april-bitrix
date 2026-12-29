import { describe, expect, it } from 'vitest';
import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import type { IBXCompany } from '@bitrix/domain';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { DEFAULT_KONSTRUCTOR_APP_CONFIG } from '@/modules/entities/app-settings/model/types';
import { complectVariantReducer } from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import type { PortalState } from '@/modules/entities/portal/model/PortalSlice';
import { rowSetReducer } from '@/modules/entities/row-set/model/RowSetSlice';
import { snapshotActions, snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { dealSendActions, dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import { canStartExpressInvoice, expressEntry, ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { appActions, appReducer } from '../AppSlice';
import { selectExpressStartInput } from '../express.selectors';
import { setupSessionResetListener } from '../listeners/session-reset.listener';
import type { RootState } from '../store';

/** Портал загружен, смарта вариантов нет; счета портала включены. */
const PORTAL: PortalState = { current: null, isFetched: true, error: null, status: 'succeeded' };
const SETTINGS = { config: { ...DEFAULT_KONSTRUCTOR_APP_CONFIG, invoicesEnabled: true }, status: 'ready', error: null };

const makeStore = () => {
    const listeners = createListenerMiddleware();
    setupSessionResetListener(listeners);
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            rowSet: rowSetReducer,
            snapshot: snapshotReducer,
            dealSend: dealSendReducer,
            complectVariant: complectVariantReducer,
            portal: (state: PortalState = PORTAL) => state,
            appSettings: (state: typeof SETTINGS = SETTINGS) => state,
        }),
        middleware: getDefault => getDefault({ serializableCheck: false }).prepend(listeners.middleware),
    });
    store.dispatch(appActions.setAppData(appData));
    // слепка у сделки нет
    store.dispatch(snapshotActions.none());
    return store;
};

const appData = {
    domain: 'april-garant.bitrix24.ru',
    user: { ID: '1' } as IBXUser,
    deal: null,
    company: null,
    dealId: 7,
};

type Store = ReturnType<typeof makeStore>;
const inputOf = (store: Store) => selectExpressStartInput(store.getState() as unknown as RootState);
const canStart = (store: Store) => canStartExpressInvoice(inputOf(store));
const entryOf = (store: Store) => expressEntry({ ...inputOf(store), hasMainRow: true });

describe('стор → решение экспресс-счёта', () => {
    it('новая сделка без слепка: плитка есть, вход начинает экспресс', () => {
        const store = makeStore();
        expect(canStart(store)).toBe(true);
        expect(entryOf(store)).toBe('start');
    });

    it('слепок пишется — плитки нет, вход ждёт; записан — плитки нет, вход уводит на «Цены»', () => {
        const store = makeStore();
        store.dispatch(snapshotActions.saveStarted());
        expect(inputOf(store).isSaving).toBe(true);
        expect(canStart(store)).toBe(false);
        expect(entryOf(store)).toBe('wait');

        store.dispatch(snapshotActions.saveDone(undefined));
        expect(inputOf(store).snapshotSaved).toBe(true);
        expect(canStart(store)).toBe(false);
        expect(entryOf(store)).toBe(ROUTE_KONSTRUCTOR.PRICES);
    });

    it('слепок записан в сессии → ⟳ (второй setAppData): плитки по-прежнему нет', () => {
        const store = makeStore();
        store.dispatch(snapshotActions.saveDone(undefined));

        store.dispatch(appActions.setAppData(appData));

        expect(store.getState().snapshot.status).toBe('none');
        expect(canStart(store)).toBe(false);
        expect(entryOf(store)).toBe(ROUTE_KONSTRUCTOR.PRICES);
    });

    it('сделка отправляется в фоне («Домой») — плитки нет, вход ждёт', () => {
        const store = makeStore();
        store.dispatch(dealSendActions.started({ requestKey: null }));
        expect(inputOf(store).isSaving).toBe(true);
        expect(canStart(store)).toBe(false);
        expect(entryOf(store)).toBe('wait');
    });

    it('запись упала (слепок или отправка сделки) — сборка может быть: плитки нет, вход уводит', () => {
        const snapshotFailed = makeStore();
        snapshotFailed.dispatch(snapshotActions.saveFailed('Network Error'));
        expect(inputOf(snapshotFailed).isSaveFailed).toBe(true);
        expect(canStart(snapshotFailed)).toBe(false);
        expect(entryOf(snapshotFailed)).toBe(ROUTE_KONSTRUCTOR.PRICES);

        const sendFailed = makeStore();
        sendFailed.dispatch(dealSendActions.failed('Network Error'));
        expect(inputOf(sendFailed).isSaveFailed).toBe(true);
        expect(canStart(sendFailed)).toBe(false);
    });

    it('экспресс уже идёт: упавшая запись плитку не прячет, флаг держит её и вход', () => {
        const store = makeStore();
        store.dispatch(appActions.expressInvoiceStarted());
        store.dispatch(snapshotActions.saveFailed('Network Error'));
        expect(canStart(store)).toBe(true);
        expect(entryOf(store)).toBe('stay');
    });
});

describe('стор → решение: компания без сделки', () => {
    const companyData = {
        ...appData,
        dealId: null,
        company: { ID: '9', TITLE: 'firma test' } as unknown as IBXCompany,
        // поиск открытой сделки компании прошёл и сделки не нашёл
        companyDealAbsent: true,
    };

    const makeCompanyStore = () => {
        const listeners = createListenerMiddleware();
        setupSessionResetListener(listeners);
        const store = configureStore({
            reducer: combineReducers({
                app: appReducer,
                rowSet: rowSetReducer,
                snapshot: snapshotReducer,
                dealSend: dealSendReducer,
                complectVariant: complectVariantReducer,
                portal: (state: PortalState = PORTAL) => state,
                appSettings: (state: typeof SETTINGS = SETTINGS) => state,
            }),
            middleware: getDefault => getDefault({ serializableCheck: false }).prepend(listeners.middleware),
        });
        // без сделки слепок не читается: статус остаётся idle
        store.dispatch(appActions.setAppData(companyData));
        return store;
    };

    it('поиск сделки компании не дал ответа (упал, нет воронки) — плитки нет, вход на старт', () => {
        const store = makeCompanyStore();
        store.dispatch(appActions.setAppData({ ...companyData, companyDealAbsent: undefined }));
        expect(inputOf(store as unknown as Store).isCompanyDealAbsent).toBe(false);
        expect(canStart(store as unknown as Store)).toBe(false);
        expect(entryOf(store as unknown as Store)).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('слепок idle навсегда: вечного ожидания нет, плитка есть, вход начинает экспресс', () => {
        const store = makeCompanyStore();
        expect(store.getState().snapshot.status).toBe('idle');
        expect(inputOf(store as unknown as Store).isCompanyDealAbsent).toBe(true);
        expect(canStart(store as unknown as Store)).toBe(true);
        expect(entryOf(store as unknown as Store)).toBe('start');
    });

    it('«Создать сделку» в полёте — плитки нет; сделка создана и сборка записана — тоже нет', () => {
        const store = makeCompanyStore();
        store.dispatch(dealSendActions.started({ requestKey: 'key-1' }));
        expect(canStart(store as unknown as Store)).toBe(false);

        store.dispatch(appActions.setDealId(700));
        // у новой сделки слепка нет; отправка закончилась
        store.dispatch(snapshotActions.none());
        store.dispatch(dealSendActions.done({ dealId: 700, created: true, warnings: [], sent: null }));
        // до записи сборки сделка выглядит пустой: плитка была бы
        expect(inputOf(store as unknown as Store).hasDeal).toBe(true);
        expect(canStart(store as unknown as Store)).toBe(true);

        // сборка дошла до сделки — экспресс бы её перезаписал: плитки нет, вход уводит
        store.dispatch(snapshotActions.saveDone(undefined));
        expect(inputOf(store as unknown as Store).snapshotSaved).toBe(true);
        expect(canStart(store as unknown as Store)).toBe(false);
        expect(entryOf(store as unknown as Store)).toBe(ROUTE_KONSTRUCTOR.PRICES);
    });
});
