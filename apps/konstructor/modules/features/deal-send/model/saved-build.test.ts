import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto } from '@workspace/nest-konstructor-api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE } from '@/modules/entities/complect-variant/model/dto';
import { recordOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import {
    rootStateWithVariants,
    twoGarantGeneral,
} from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { saveDealIfChanged, sendDeal } from './deal-send-thunk';
import { isDealSaveNeeded, takeRestoredBuild, takeSavedBuild } from './saved-build';

/** Переход к документам сохраняет сделку, только если сборка менялась. */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
}));

vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = mocks.send;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));

const OPEN_ID = 201;

/** Смарт «Варианты комплекта» на портале: с ним сборка без варианта ждёт сохранения. */
const withVariantSmart = (state: RootState): RootState => {
    const smarts = [{ type: 'complect_variant', entityTypeId: 177 }];
    const current = { ...state.portal.current, smarts } as unknown as RootState['portal']['current'];
    return { ...state, portal: { ...state.portal, current } };
};

const baseState = (openVariantSmartId: number | null = OPEN_ID): RootState =>
    withVariantSmart(
        rootStateWithVariants(
            openVariantSmartId === null ? [] : [recordOf(1, OPEN_ID, 'ur')],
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
        const dealSend = dealSendReducer(state.dealSend, dealSendActions.failed('Network Error'));
        expect(isDealSaveNeeded({ ...state, dealSend })).toBe(true);
    });

    it('изменился черновик отчёта о поставке: сохранять', () => {
        const state = withSaved(baseState());
        const draft = { ...state.supplyReport.draft, any: 'x' } as RootState['supplyReport']['draft'];
        expect(isDealSaveNeeded({ ...state, supplyReport: { ...state.supplyReport, draft } })).toBe(true);
    });

    it('слепок поставщика не помнит: приход поставщика сам по себе не повод сохранять', () => {
        const state = baseState();
        const saved = takeRestoredBuild({ ...state, snapshot: { ...state.snapshot, provider: null } });
        expect(saved?.providerId).toBeNull();
        expect(isDealSaveNeeded({ ...state, dealSend: { ...state.dealSend, saved } })).toBe(false);
    });

    it('слепок помнит другого поставщика: сохранять', () => {
        const state = baseState();
        const saved = takeRestoredBuild({ ...state, snapshot: { ...state.snapshot, provider: { id: '999', name: 'Другой' } } });
        expect(isDealSaveNeeded({ ...state, dealSend: { ...state.dealSend, saved } })).toBe(true);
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
});
