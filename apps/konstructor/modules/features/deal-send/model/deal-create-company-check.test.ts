import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IBXDeal } from '@bitrix/index';
import { appReducer } from '@/modules/app/model/AppSlice';
import type { CompanyDealLookup } from '@/modules/app/lib/initialize/app-init/company-entry.util';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { COMPANY_DEAL_CHECK_FAILED, companyDealExistsText } from '../lib/company-deal-check.util';
import { dealSendReducer } from './DealSendSlice';
import { createDealForInvoice, sendDeal } from './deal-send-thunk';
import { dealSendProgress } from './deal-send-progress';

/**
 * Перед созданием сделки (dealId нет) отправка ещё раз ищет открытую сделку
 * компании: found и unknown — отказ без запроса deal-send, none — создаём. Одна
 * проверка на обе кнопки: «Создать сделку» (sendDeal) и «Создать сделку и
 * выставить счёт» (createDealForInvoice). Поиск, сеть, слепок и Bitrix подменены.
 */
const mocks = vi.hoisted(() => ({
    lookup: vi.fn<(companyId: number) => Promise<CompanyDealLookup>>(),
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(operationId: string) => Promise<DealSendStatusResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
    readDeal: vi.fn<(dealId: number) => Promise<IBXDeal | null>>(),
}));

vi.mock('@/modules/app/lib/initialize/app-init/company-entry.util', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/app/lib/initialize/app-init/company-entry.util')>()),
    findOpenCompanyDeal: (companyId: number) => mocks.lookup(companyId),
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
vi.mock('@/modules/entities/deal', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal')>()),
    readDeal: mocks.readDeal,
}));
vi.mock('../lib/deal-write-status.util', async importOriginal => {
    const actual = await importOriginal<typeof import('../lib/deal-write-status.util')>();
    return {
        ...actual,
        waitForDealWrite: (operationId: string, fetchStatus: Parameters<typeof actual.waitForDealWrite>[1]) =>
            actual.waitForDealWrite(operationId, fetchStatus, { intervalMs: 0, maxAttempts: 3, wait: () => Promise.resolve() }),
    };
});

const NEW_DEAL_ID = 700;

/** Компания без сделки: пользователь и компания есть, dealId нет. */
const companyState = (): RootState => {
    const base = rootStateWithVariants([], []);
    return {
        ...base,
        app: {
            ...base.app,
            dealId: null,
            companyDealAbsent: true,
            bitrix: {
                user: { ID: 5 } as unknown as RootState['app']['bitrix']['user'],
                deal: null,
                company: { ID: '9', TITLE: 'ООО Ромашка' } as unknown as RootState['app']['bitrix']['company'],
                assignedUser: null,
                assigneeStatus: 'none',
            },
        },
    };
};

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            dealSend: dealSendReducer(current.dealSend, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });

afterEach(() => {
    dealSendProgress.reset();
});

beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.send.mockResolvedValue({ dealId: NEW_DEAL_ID, created: true, skipped: [], operationId: 'op-1', warnings: [] });
    mocks.status.mockResolvedValue({
        operationId: 'op-1',
        state: 'completed',
        done: true,
        ok: true,
        attemptsMade: 1,
        error: null,
        result: null,
    });
    mocks.saveSnapshot.mockImplementation(() => async () => true);
    mocks.readDeal.mockResolvedValue({ ID: NEW_DEAL_ID, COMPANY_ID: '9' } as unknown as IBXDeal);
});

/** Обе кнопки, создающие сделку: итог — текст отказа или null, если сделка создана. */
const buttons = {
    '«Создать сделку»': async (store: ReturnType<typeof makeStore>): Promise<string | null> => {
        await store.dispatch(sendDeal());
        const { dealSend, app } = store.getState();
        return app.dealId === null ? dealSend.error : null;
    },
    '«Создать сделку и выставить счёт»': async (store: ReturnType<typeof makeStore>): Promise<string | null> => {
        const outcome = await store.dispatch(createDealForInvoice());
        return outcome.ok ? null : outcome.error;
    },
};

describe.each(Object.entries(buttons))('%s: проверка открытой сделки компании перед созданием', (_, press) => {
    it('у компании уже есть открытая сделка — отказ с её номером, deal-send не уходит', async () => {
        mocks.lookup.mockResolvedValue({ kind: 'found', dealId: 812 });
        const store = makeStore(companyState());

        const refusal = await press(store);

        expect(refusal).toBe(companyDealExistsText(812));
        expect(refusal).toBe('У компании уже есть открытая сделка № 812: нажмите ⟳, чтобы открыть её');
        expect(mocks.lookup).toHaveBeenCalledWith(9);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(store.getState().app.dealId).toBeNull();
        expect(store.getState().dealSend.status).toBe('error');
    });

    it('сделки компании проверить не удалось — отказ, deal-send не уходит', async () => {
        mocks.lookup.mockResolvedValue({ kind: 'unknown' });
        const store = makeStore(companyState());

        const refusal = await press(store);

        expect(refusal).toBe(COMPANY_DEAL_CHECK_FAILED);
        expect(refusal).toBe('Не удалось проверить сделки компании: нажмите ⟳ и повторите');
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('открытой сделки нет — сделка создаётся, проверка одна', async () => {
        mocks.lookup.mockResolvedValue({ kind: 'none' });
        const store = makeStore(companyState());

        const refusal = await press(store);

        expect(refusal).toBeNull();
        expect(mocks.lookup).toHaveBeenCalledTimes(1);
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(store.getState().app.dealId).toBe(NEW_DEAL_ID);
        // у компании теперь есть сделка: признак «сделки нет» снят
        expect(store.getState().app.companyDealAbsent).toBe(false);
    });
});

describe('сделка уже есть', () => {
    it('сохранение в неё сделки компании не ищет', async () => {
        const state = companyState();
        const store = makeStore({ ...state, app: { ...state.app, dealId: 55, companyDealAbsent: false } });
        mocks.send.mockResolvedValue({ dealId: 55, created: false, skipped: [], operationId: 'op-1', warnings: [] });

        await store.dispatch(sendDeal());

        expect(mocks.lookup).not.toHaveBeenCalled();
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });
});
