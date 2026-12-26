import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import type { IBXCompany } from '@bitrix/domain';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { complectVariantReducer } from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { resetEmployeeReads } from '@/modules/entities/deal';
import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { documentProviderReducer } from '@/modules/entities/provider/model/DocumentProviderSlice';
import { snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import type { DealSendRequest } from '@/modules/features/deal-send/lib/build-deal-send.util';
import { dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import { dealSendProgress } from '@/modules/features/deal-send/model/deal-send-progress';
import { initialSetsChoice } from '../../lib/invoice-sets-choice.util';
import { issueInvoice, type IssueInvoiceOutcome, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * «Создать сделку и выставить счёт» — экспресс-счёт из компании без сделки.
 * Сделку создаёт настоящий createDealForInvoice (та же отправка, что «Создать
 * сделку»); сеть бэка, Битрикс, слепок и варианты подменены. Проверяются
 * порядок шагов, отказы и повтор без второй сделки.
 */
const mocks = vi.hoisted(() => ({
    events: [] as string[],
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(operationId: string) => Promise<DealSendStatusResponseDto>>(),
    readDeal: vi.fn<(dealId: number) => Promise<IBXDeal | null>>(),
    saveSnapshot: vi.fn<() => Promise<boolean>>(),
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    hasVariantSmart: vi.fn<() => boolean>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/features/deal-send/lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = async (request: DealSendRequest) => {
            mocks.events.push(request.dealId ? 'deal-update' : 'deal-create');
            return mocks.send(request);
        };
        status = mocks.status;
    },
}));
// опрос записи без пауз
vi.mock('@/modules/features/deal-send/lib/deal-write-status.util', async importOriginal => {
    const actual = await importOriginal<typeof import('@/modules/features/deal-send/lib/deal-write-status.util')>();
    return {
        ...actual,
        waitForDealWrite: (operationId: string, fetchStatus: Parameters<typeof actual.waitForDealWrite>[1]) =>
            actual.waitForDealWrite(operationId, fetchStatus, { intervalMs: 0, maxAttempts: 3, wait: () => Promise.resolve() }),
    };
});
vi.mock('@/modules/entities/deal', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal')>()),
    readDeal: mocks.readDeal,
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => async () => {
        mocks.events.push('snapshot');
        return mocks.saveSnapshot();
    },
}));
vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: async (request: InvoiceGenerateRequest) => {
        mocks.events.push('invoice');
        return mocks.generateDealInvoice(request);
    },
}));
// блокеры проверяются своими тестами; смарт вариантов задаёт тест
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
    selectHasVariantSmart: () => Boolean(mocks.hasVariantSmart()),
}));
const NEW_VARIANT_ID = 55;
vi.mock('@/modules/entities/complect-variant', async importOriginal => {
    const actual = await importOriginal<typeof import('@/modules/entities/complect-variant')>();
    return {
        ...actual,
        // список вариантов новой сделки: пустой
        fetchComplectVariants: (): AppThunk<Promise<void>> => async dispatch => {
            mocks.events.push('variants-list');
            dispatch(actual.complectVariantActions.loaded({ records: [], composition: null }));
        },
        // первый вариант заводится и открывается
        ensureFirstVariant: (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
            mocks.events.push('ensure-first');
            if (!mocks.hasVariantSmart() || getState().complectVariant.status !== 'ready') return false;
            dispatch(actual.complectVariantActions.setOpenVariant(NEW_VARIANT_ID));
            return true;
        },
    };
});

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const company = { ID: '9', TITLE: 'firma test' } as unknown as IBXCompany;
const NEW_DEAL_ID = 700;
const NEW_DEAL = { ID: NEW_DEAL_ID, TITLE: 'firma test', ASSIGNED_BY_ID: '5', COMPANY_ID: '9' } as unknown as IBXDeal;
const RESPONSE = { invoiceNumber: '', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;

const created = (): DealSendResponseDto => ({ dealId: NEW_DEAL_ID, created: true, skipped: [], operationId: 'op-1', warnings: [] });
const written = (): DealSendStatusResponseDto => ({
    operationId: 'op-1',
    state: 'completed',
    done: true,
    ok: true,
    attemptsMade: 1,
    error: null,
    result: null,
});

/** Компания без сделки: список вариантов не читался (idle), экспресс-счёт начат. */
const makeStore = () => {
    const fixture = rootStateWithVariantsAndTemplate([], []);
    const base: RootState = { ...fixture, complectVariant: complectVariantReducer(undefined, { type: '@@init' }) };
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            dealSend: dealSendReducer(current.dealSend, action),
            snapshot: snapshotReducer(current.snapshot, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
            complectVariant: complectVariantReducer(current.complectVariant, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
    store.dispatch(appActions.setAppData({ domain: fixture.app.domain, user, deal: null, company, dealId: null }));
    store.dispatch(appActions.expressInvoiceStarted());
    return store;
};

const params = (retry: IssueInvoiceParams['retry'] = null): IssueInvoiceParams => ({
    plan: 'first',
    targetVariantSmartId: null,
    choice: initialSetsChoice(),
    format: 'pdf',
    withStamps: true,
    invoiceNumber: '',
    cancelInvoiceIds: [],
    retry,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted: () => undefined,
});

/** Фоновое подтверждение создания (слепок, опрос, чтение сделки) успевает закончиться. */
const flush = async () => {
    for (let step = 0; step < 20; step += 1) await Promise.resolve();
};

/** `expected` идут в `events` в этом порядке (между ними могут быть другие шаги). */
const inOrder = (events: string[], expected: string[]): boolean => {
    let from = 0;
    return expected.every(step => {
        const index = events.indexOf(step, from);
        if (index < 0) return false;
        from = index + 1;
        return true;
    });
};

const creations = () => mocks.events.filter(event => event === 'deal-create').length;
const errorOf = (outcome: IssueInvoiceOutcome) => (outcome.ok ? '' : outcome.error);

beforeEach(() => {
    vi.resetAllMocks();
    resetEmployeeReads();
    mocks.events.length = 0;
    mocks.send.mockResolvedValue(created());
    mocks.status.mockResolvedValue(written());
    mocks.readDeal.mockResolvedValue(NEW_DEAL);
    mocks.saveSnapshot.mockResolvedValue(true);
    mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
});

afterEach(() => {
    dealSendProgress.reset();
});

describe('«Создать сделку и выставить счёт»: порядок шагов', () => {
    it('портал со смартом: сделка → слепок → список и первый вариант → счёт в новую сделку', async () => {
        mocks.hasVariantSmart.mockReturnValue(true);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await flush();

        expect(outcome.ok).toBe(true);
        expect(inOrder(mocks.events, ['deal-create', 'snapshot', 'variants-list', 'ensure-first', 'invoice'])).toBe(true);
        expect(creations()).toBe(1);
        const request = mocks.generateDealInvoice.mock.calls[0]?.[0];
        expect(request?.dealId).toBe(NEW_DEAL_ID);
        expect(request?.variantSmartId).toBe(NEW_VARIANT_ID);
        expect(store.getState().app.dealId).toBe(NEW_DEAL_ID);
        expect(store.getState().app.expressInvoice).toBe(false);
    });

    it('портал без смарта: сделка → слепок → счёт, список вариантов не читается', async () => {
        mocks.hasVariantSmart.mockReturnValue(false);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await flush();

        expect(outcome.ok).toBe(true);
        expect(inOrder(mocks.events, ['deal-create', 'snapshot', 'invoice'])).toBe(true);
        expect(mocks.events).not.toContain('variants-list');
        expect(mocks.generateDealInvoice.mock.calls[0]?.[0]?.variantSmartId).toBeUndefined();
    });
});

describe('«Создать сделку и выставить счёт»: отказы', () => {
    it('сделка не создалась — счёт не уходит, флаг стоит, причина названа', async () => {
        mocks.hasVariantSmart.mockReturnValue(true);
        mocks.send.mockRejectedValue(new Error('Network Error'));
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await flush();

        expect(outcome.ok).toBe(false);
        expect(errorOf(outcome)).toBe('Сделка не создана, счёт не выставлен: Network Error');
        expect(mocks.events).not.toContain('invoice');
        expect(store.getState().app.dealId).toBeNull();
        expect(store.getState().app.expressInvoice).toBe(true);
    });

    it.each([true, false])(
        'сделка создана, счёт отказал — повтор идёт в неё же, второй сделки нет (смарт: %s)',
        async hasSmart => {
            mocks.hasVariantSmart.mockReturnValue(hasSmart);
            mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Request failed with status code 400'));
            const store = makeStore();

            const failed = await store.dispatch(issueInvoice(params()));
            await flush();

            expect(failed.ok).toBe(false);
            expect(errorOf(failed)).toMatch(/^Сделка создана, счёт не выставлен: /);
            expect(store.getState().app.dealId).toBe(NEW_DEAL_ID);
            expect(store.getState().app.expressInvoice).toBe(true);

            const second = await store.dispatch(issueInvoice(params(failed.ok ? null : failed.retry)));
            await flush();

            expect(second.ok).toBe(true);
            expect(creations()).toBe(1);
            expect(mocks.generateDealInvoice).toHaveBeenCalledTimes(2);
            expect(mocks.generateDealInvoice.mock.calls[1]?.[0]?.dealId).toBe(NEW_DEAL_ID);
            expect(store.getState().app.expressInvoice).toBe(false);
        },
    );
});
