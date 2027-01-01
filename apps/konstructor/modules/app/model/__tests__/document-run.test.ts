import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { serviceOfferActions, serviceOfferReducer } from '@/modules/entities/service-offer';
import { dealSendActions, dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import { APP_DEP, appActions, appReducer } from '../AppSlice';
import { openDealPage, runDocumentToDeal } from '../document-run.thunk';
import type { RootState } from '../store';

/** Документ во фрейме Битрикса: уход в сделку сразу или отдельным шагом. */
vi.mock('../../consts/app-global', async importOriginal => ({
    ...(await importOriginal<typeof import('../../consts/app-global')>()),
    IS_PROD: true,
}));
vi.mock('@/modules/entities/complect-variant', () => ({ ensureFirstVariant: () => async () => undefined }));
const mocks = vi.hoisted(() => ({
    ensureNextPeriodSaved: vi.fn<() => Promise<string | null>>(),
    saveDeal: vi.fn<() => Promise<boolean>>(),
}));
vi.mock('@/modules/features/deal-send/model/deal-send-thunk', () => ({
    saveDealBeforeDocument: () => () => mocks.saveDeal(),
    selectIsDealNotSaved: ({ dealSend }: RootState) => dealSend.status === 'error' && !dealSend.isBuildNotSaved,
    ensureNextPeriodSaved: () => () => mocks.ensureNextPeriodSaved(),
}));

const DEAL_URL = 'https://gsr.bitrix24.ru/crm/deal/details/7/';

const makeStore = (dealId: number | null = 7) =>
    configureStore({
        reducer: (
            current: RootState = {
                app: { ...appReducer(undefined, { type: '@@init' }), domain: 'gsr.bitrix24.ru', dealId },
                supplyReport: { saving: [] },
                contractDocument: { savingField: null },
                snapshot: { saveStatus: 'idle' },
            } as unknown as RootState,
            action: UnknownAction,
        ): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            dealSend: dealSendReducer(current.dealSend, action),
            serviceOffer: serviceOfferReducer(current.serviceOffer, action),
        }),
    });

describe('документ и уход в сделку', () => {
    const replace = vi.fn<(url: string) => void>();

    beforeEach(() => {
        mocks.ensureNextPeriodSaved.mockReset();
        mocks.ensureNextPeriodSaved.mockResolvedValue(null);
        mocks.saveDeal.mockReset();
        mocks.saveDeal.mockResolvedValue(false);
        replace.mockReset();
        vi.stubGlobal('window', { top: { location: { replace } } });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('готовый документ уводит в сделку, экран загрузки остаётся до ухода', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => true))).toBe(true);

        expect(replace).toHaveBeenCalledWith(DEAL_URL);
        expect(store.getState().app.busy).toBe('Открываю сделку…');
    });

    it('stay: документ готов, менеджер остаётся на экране для следующего шага', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => true, { stay: true }))).toBe(true);

        expect(replace).not.toHaveBeenCalled();
        expect(store.getState().app.busy).toBeNull();
    });

    it('stay по итогу: что показать менеджеру, видно только после задачи', async () => {
        const store = makeStore();
        const task = async () => {
            store.dispatch(dealSendActions.failureNoted('Документы на Диск не легли'));
            return true;
        };

        await store.dispatch(runDocumentToDeal('Формирую…', task, { stay: state => state.dealSend.failure !== null }));

        expect(replace).not.toHaveBeenCalled();
    });

    it('сделка не записалась: документ готов, окно остаётся с причиной', async () => {
        const store = makeStore();
        mocks.saveDeal.mockImplementation(async () => {
            store.dispatch(dealSendActions.failed('варианты не загрузились'));
            return true;
        });

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => true))).toBe(true);

        expect(replace).not.toHaveBeenCalled();
        expect(store.getState().app.busy).toBeNull();
        expect(store.getState().dealSend.failure).toBe('варианты не загрузились');
    });

    it('отказ пришёл, пока собирался документ: окно тоже остаётся', async () => {
        const store = makeStore();
        mocks.saveDeal.mockResolvedValue(true);

        await store.dispatch(
            runDocumentToDeal('Формирую…', async () => {
                store.dispatch(dealSendActions.failed('нет связи'));
                return true;
            }),
        );

        expect(replace).not.toHaveBeenCalled();
    });

    it('поля в сделке, не сохранился только слепок: его пишет и документ, окно уходит', async () => {
        const store = makeStore();
        mocks.saveDeal.mockImplementation(async () => {
            store.dispatch(dealSendActions.buildNotSaved('предложение не сохранилось'));
            return true;
        });

        await store.dispatch(runDocumentToDeal('Формирую…', async () => true));

        expect(replace).toHaveBeenCalledWith(DEAL_URL);
    });

    it('прежний сбой, а сохранять сейчас нечего: окно уходит', async () => {
        const store = makeStore();
        store.dispatch(dealSendActions.failed('нет связи'));

        await store.dispatch(runDocumentToDeal('Формирую…', async () => true));

        expect(replace).toHaveBeenCalledWith(DEAL_URL);
    });

    it('следующий период не сохранился: документа нет, причина в объявлении', async () => {
        mocks.ensureNextPeriodSaved.mockResolvedValue('нет прав на элемент');
        const store = makeStore();
        const task = vi.fn(async () => true);

        expect(await store.dispatch(runDocumentToDeal('Формирую…', task))).toBe(false);

        expect(task).not.toHaveBeenCalled();
        expect(store.getState().dealSend).toMatchObject({
            failure: 'Документ не сформирован. Следующий период не сохранён: нет прав на элемент',
            isFailureFinal: true,
        });
        expect(store.getState().app.busy).toBeNull();
    });

    it('причину уже назвало само сохранение: второй раз она не пишется', async () => {
        const store = makeStore();
        mocks.ensureNextPeriodSaved.mockImplementation(async () => {
            store.dispatch(dealSendActions.failed('нет прав на элемент'));
            return 'нет прав на элемент';
        });

        await store.dispatch(runDocumentToDeal('Формирую…', async () => true));

        expect(store.getState().dealSend).toMatchObject({ failure: 'нет прав на элемент', isFailureFinal: false });
    });

    it('элемент следующего периода создан перед документом: введённое до него дописывается, потом документ', async () => {
        const store = makeStore();
        store.dispatch(appActions.setDepartment(APP_DEP.SERVICE));
        store.dispatch(
            serviceOfferActions.periodOpened({ mode: 'smart', hasSnapshot: false, smartId: null, fields: [], values: {} }),
        );
        const typed = { ufCrm11ContractStart: '2027-01-01T00:00:00' };
        store.dispatch(serviceOfferActions.pendingAdded(typed));
        mocks.ensureNextPeriodSaved.mockImplementation(async () => {
            store.dispatch(serviceOfferActions.setSmartId(77));
            setTimeout(() => store.dispatch(serviceOfferActions.pendingWritten(typed)), 20);
            return null;
        });
        const task = vi.fn(async () => {
            expect(store.getState().serviceOffer.pending).toEqual({});
            return true;
        });

        expect(await store.dispatch(runDocumentToDeal('Формирую…', task))).toBe(true);

        expect(task).toHaveBeenCalledTimes(1);
    });

    it('открывается другой период: документ не начинается', async () => {
        const store = makeStore();
        store.dispatch(serviceOfferActions.switching(true));
        const task = vi.fn(async () => true);

        expect(await store.dispatch(runDocumentToDeal('Формирую…', task))).toBe(false);

        expect(task).not.toHaveBeenCalled();
        expect(mocks.ensureNextPeriodSaved).not.toHaveBeenCalled();
    });

    it('документ не собрался: остаёмся на экране', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => false))).toBe(false);

        expect(replace).not.toHaveBeenCalled();
        expect(store.getState().app.busy).toBeNull();
    });

    it('openDealPage: следующий шаг сам уводит в сделку; без сделки идти некуда', () => {
        expect(makeStore().dispatch(openDealPage())).toBe(true);
        expect(replace).toHaveBeenCalledTimes(1);

        const withoutDeal = makeStore(null);
        expect(withoutDeal.dispatch(openDealPage())).toBe(false);
        expect(withoutDeal.getState().app.busy).toBeNull();
        expect(replace).toHaveBeenCalledTimes(1);
    });

    it('другой документ ещё формируется: второй не запускается', async () => {
        const store = makeStore();
        store.dispatch(appActions.setBusy('Формирую КП…'));
        const task = vi.fn(async () => true);

        expect(await store.dispatch(runDocumentToDeal('Формирую…', task))).toBe(false);
        expect(task).not.toHaveBeenCalled();
    });
});
