import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '@/modules/entities/deal';
import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { recordOf, variantItems } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { documentProviderReducer } from '@/modules/entities/provider/model/DocumentProviderSlice';
import { snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { initialSetsChoice } from '../../lib/invoice-sets-choice.util';
import { issueInvoice, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * Экспресс-счёт: флаг снимается только успешной выдачей. Записанный слепок
 * (commit) его не снимает. Повтор планом first при уже открытом варианте пишет
 * вариант и ждёт запись до запроса счёта.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    saveSnapshot: vi.fn<() => Promise<boolean>>(),
    syncOpenVariant: vi.fn<() => Promise<boolean>>(),
    ensureFirstVariant: vi.fn<() => Promise<void>>(),
    hasVariantSmart: vi.fn<() => boolean>(),
    events: [] as string[],
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: mocks.generateDealInvoice,
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// блокеры счёта проверяются своими тестами; смарт вариантов задаёт тест
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
    selectHasVariantSmart: () => Boolean(mocks.hasVariantSmart()),
    selectInvoiceOpenVariantId: (state: RootState) =>
        mocks.hasVariantSmart() ? state.complectVariant.openVariantSmartId : null,
}));
vi.mock('@/modules/entities/complect-variant', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/complect-variant')>()),
    ensureFirstVariant: () => async () => {
        mocks.events.push('ensure-first');
        await mocks.ensureFirstVariant();
    },
    syncOpenComplectVariant: () => async () => {
        mocks.events.push('sync-variant');
        return mocks.syncOpenVariant();
    },
}));
// товары сделки фоном после плана first: сеть не нужна
vi.mock('@/modules/features/deal-send', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/features/deal-send')>()),
    saveDealInBackground: () => () => undefined,
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => mocks.saveSnapshot(),
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
// ответственный сделки — сам менеджер: подписанта читать не нужно
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '5' } as unknown as IBXDeal;
const RESPONSE = { invoiceNumber: '', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;

/** `openVariantSmartId` — вариант, открытый к повтору (заведён прошлой попыткой). */
const makeStore = (openVariantSmartId?: number | null) => {
    const base = rootStateWithVariantsAndTemplate(
        [recordOf(1, 102, 'buh')],
        variantItems,
        undefined,
        openVariantSmartId === undefined ? {} : { openVariantSmartId },
    );
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            snapshot: snapshotReducer(current.snapshot, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
    const { app } = base;
    store.dispatch(
        appActions.setAppData({ domain: app.domain, user, deal: DEAL, company: app.bitrix.company, dealId: app.dealId }),
    );
    store.dispatch(appActions.expressInvoiceStarted());
    return store;
};

const params = (onBuildCommitted: () => void): IssueInvoiceParams => ({
    plan: 'first',
    targetVariantSmartId: null,
    choice: initialSetsChoice(),
    format: 'pdf',
    withStamps: true,
    invoiceNumber: '',
    invoiceDate: '2027-01-15',
    cancelInvoiceIds: [],
    retry: null,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted,
});

describe('флаг экспресс-счёта в issueInvoice', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        mocks.events.length = 0;
        mocks.saveSnapshot.mockResolvedValue(true);
    });

    it('слепок записан (commit) — флаг ещё стоит; счёт выдан — снят', async () => {
        mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
        const store = makeStore();
        const flagAtCommit: boolean[] = [];

        const outcome = await store.dispatch(issueInvoice(params(() => flagAtCommit.push(store.getState().app.expressInvoice))));

        expect(outcome.ok).toBe(true);
        expect(flagAtCommit).toEqual([true]);
        expect(store.getState().app.expressInvoice).toBe(false);
    });

    it('слепок записан, выдача отказала — флаг экспресса остаётся (план повтора — express-baseline.test)', async () => {
        mocks.generateDealInvoice.mockRejectedValue(new Error('Request failed with status code 400'));
        const store = makeStore();
        const commits: boolean[] = [];

        const outcome = await store.dispatch(issueInvoice(params(() => commits.push(true))));

        expect(outcome.ok).toBe(false);
        expect(commits).toEqual([true]);
        expect(store.getState().app.expressInvoice).toBe(true);
    });

    it('слепок не записался — флаг остаётся, commit не вызывается', async () => {
        mocks.saveSnapshot.mockResolvedValue(false);
        const store = makeStore();
        const commits: boolean[] = [];

        const outcome = await store.dispatch(issueInvoice(params(() => commits.push(true))));

        expect(outcome.ok).toBe(false);
        expect(commits).toEqual([]);
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();
        expect(store.getState().app.expressInvoice).toBe(true);
    });
});

describe('повтор экспресс-счёта планом first на портале со смартом', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        mocks.events.length = 0;
        mocks.hasVariantSmart.mockReturnValue(true);
        mocks.saveSnapshot.mockResolvedValue(true);
        mocks.generateDealInvoice.mockImplementation(async () => {
            mocks.events.push('invoice');
            return RESPONSE;
        });
    });

    it('вариант открыт прошлой попыткой: запись варианта ждётся до запроса счёта, нового варианта нет', async () => {
        mocks.syncOpenVariant.mockResolvedValue(true);
        const store = makeStore(102);

        const outcome = await store.dispatch(issueInvoice(params(() => undefined)));

        expect(outcome.ok).toBe(true);
        expect(mocks.events).toEqual(['sync-variant', 'invoice']);
        expect(mocks.ensureFirstVariant).not.toHaveBeenCalled();
        expect(sentVariant()).toBe(102);
    });

    it('вариант не записался — счёт не выставлен, флаг остаётся', async () => {
        mocks.syncOpenVariant.mockResolvedValue(false);
        const store = makeStore(102);

        const outcome = await store.dispatch(issueInvoice(params(() => undefined)));

        expect(outcome.ok).toBe(false);
        expect(outcome.ok ? '' : outcome.error).toMatch(/^Вариант не записан, счёт не выставлен/);
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();
        expect(store.getState().app.expressInvoice).toBe(true);
    });

    it('вариант не открыт: заводится первый (ensureFirstVariant), запись открытого здесь не делается', async () => {
        const store = makeStore();
        // вариант «завёлся»: тесту важен только порядок шагов
        mocks.ensureFirstVariant.mockResolvedValue(undefined);

        await store.dispatch(issueInvoice(params(() => undefined)));

        expect(mocks.events[0]).toBe('ensure-first');
        expect(mocks.events).not.toContain('sync-variant');
    });
});

/** Вариант, к которому привязан ушедший счёт. */
function sentVariant(): number | null | undefined {
    return mocks.generateDealInvoice.mock.calls[0]?.[0]?.variantSmartId;
}
