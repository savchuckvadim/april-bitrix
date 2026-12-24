import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE } from '@/modules/entities/complect-variant/model/dto';
import { recordOf, snapshotRowsOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    twoGarantGeneral,
} from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { saveDealIfChanged, sendDeal } from './deal-send-thunk';
import { isDealSaveNeeded, takeSavedBuild } from './saved-build';

/** Переход к документам сохраняет сделку, только если сборка менялась. */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(id: string) => Promise<DealSendStatusResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
}));

vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = mocks.send;
        status = mocks.status;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));

const OPEN_ID = 201;

/** Запись открытого варианта: та же сборка, что на экране. */
const openRows = (): string => snapshotRowsOf(oneGarantGeneral());

/** Смарт «Варианты комплекта» на портале: с ним сборка без варианта ждёт сохранения. */
const withVariantSmart = (state: RootState): RootState => {
    const smarts = [{ type: 'complect_variant', entityTypeId: 177 }];
    const current = { ...state.portal.current, smarts } as unknown as RootState['portal']['current'];
    return { ...state, portal: { ...state.portal, current } };
};

const baseState = (openVariantSmartId: number | null = OPEN_ID): RootState =>
    withVariantSmart(
        rootStateWithVariants(
            openVariantSmartId === null ? [] : [recordOf(1, OPEN_ID, 'buh', openRows())],
            [{ id: OPEN_ID, title: 'Бухгалтеру', stageId: 'DT1:NEW' }],
            undefined,
            { mode: COMPLECT_MODE.compare, openVariantSmartId },
        ),
    );

const withSaved = (state: RootState): RootState => ({
    ...state,
    dealSend: { ...state.dealSend, saved: takeSavedBuild(state) },
});

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            dealSend: dealSendReducer(current.dealSend, action),
        }),
    });

describe('нужно ли сохранять сделку при переходе к документам', () => {
    it('что лежит в сделке, неизвестно: сохранять', () => {
        expect(isDealSaveNeeded(baseState())).toBe(true);
    });

    it('сборка не менялась: сохранять нечего', () => {
        expect(isDealSaveNeeded(withSaved(baseState()))).toBe(false);
    });

    it('у сделки ещё нет варианта: сохранять, его заводит сохранение', () => {
        expect(isDealSaveNeeded(withSaved(baseState(null)))).toBe(true);
    });

    it('поменялись строки: сохранять', () => {
        const state = withSaved(baseState());
        expect(isDealSaveNeeded({ ...state, rowSet: { ...state.rowSet, general: twoGarantGeneral() } })).toBe(true);
    });

    it('поменялся регион: сохранять', () => {
        const state = withSaved(baseState());
        const context = { ...state.rowSet.context, regionCode: 'другой' };
        expect(isDealSaveNeeded({ ...state, rowSet: { ...state.rowSet, context } })).toBe(true);
    });

    it('прошлое сохранение упало: повторять, даже если сборка та же', () => {
        const state = withSaved(baseState());
        let dealSend = dealSendReducer(state.dealSend, dealSendActions.failed('Network Error'));
        dealSend = dealSendReducer(dealSend, dealSendActions.failureDismissed());
        expect(isDealSaveNeeded({ ...state, dealSend })).toBe(true);
    });

    it('приложение обновили: что в сделке, снова неизвестно', () => {
        const state = withSaved(baseState());
        const dealSend = dealSendReducer(state.dealSend, appActions.reload());
        expect(isDealSaveNeeded({ ...state, dealSend })).toBe(true);
    });

    it('изменился черновик отчёта о поставке: сохранять', () => {
        const state = withSaved(baseState());
        const draft = { ...state.supplyReport.draft, any: 'x' } as RootState['supplyReport']['draft'];
        expect(isDealSaveNeeded({ ...state, supplyReport: { ...state.supplyReport, draft } })).toBe(true);
    });

    it('выбрали другого поставщика: сохранять', () => {
        const state = withSaved(baseState());
        const current = { ...state.documentProvider.current!, id: '999', name: 'Другой' };
        expect(isDealSaveNeeded({ ...state, documentProvider: { ...state.documentProvider, current } })).toBe(true);
    });

    it('сменили шаблон КП: он лежит в слепке сделки, сохранять', () => {
        const state = withSaved(baseState());
        expect(isDealSaveNeeded({ ...state, snapshot: { ...state.snapshot, templateId: 77 } })).toBe(true);
    });

    it('запись открытого варианта отстала от сборки: сохранять', () => {
        const state = withSaved(baseState());
        const records = [recordOf(1, OPEN_ID, 'ur')];
        expect(isDealSaveNeeded({ ...state, complectVariant: { ...state.complectVariant, records } })).toBe(true);
    });

    it('«следующий период» вариантов не заводит: без правок сохранять нечего', () => {
        const state = baseState(null);
        const serviceOffer = { ...state.serviceOffer, mode: 'smart' as const };
        const app = { ...state.app, department: APP_DEP.SERVICE };
        expect(isDealSaveNeeded(withSaved({ ...state, app, serviceOffer }))).toBe(false);
    });
});

describe('переход к документам', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [] });
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    it('после удачного сохранения повторный переход запросов не шлёт', async () => {
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        store.dispatch(saveDealIfChanged());
        expect(store.getState().dealSend.status).toBe('done');
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сборка неизвестна: переход сохраняет', async () => {
        const store = makeStore(baseState());
        store.dispatch(saveDealIfChanged());
        await vi.waitFor(() => expect(store.getState().dealSend.status).toBe('done'));
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сделки нет: переход её не создаёт', () => {
        const state = baseState();
        const store = makeStore({ ...state, app: { ...state.app, dealId: null } });
        store.dispatch(saveDealIfChanged());
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('слепок не записался: сделка остаётся несохранённой', async () => {
        mocks.saveSnapshot.mockImplementation(() => async () => false);
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        expect(store.getState().dealSend.saved).toBeNull();
        expect(isDealSaveNeeded(store.getState())).toBe(true);
    });

    it('запись не подтвердилась: следующий переход её повторит', async () => {
        mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [], operationId: 'op-1' });
        mocks.status.mockResolvedValue({ operationId: 'op-1', state: 'not_found', done: false, ok: false, error: null } as unknown as DealSendStatusResponseDto);
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        expect(store.getState().dealSend.status).toBe('done');
        expect(isDealSaveNeeded(store.getState())).toBe(true);
    });

    it('«Далее» во время сохранения без новых правок: второго запроса нет', async () => {
        const store = makeStore(baseState());
        const sending = store.dispatch(sendDeal());
        store.dispatch(saveDealIfChanged());
        await sending;
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(store.getState().dealSend.resaveQueued).toBe(false);
    });
});
