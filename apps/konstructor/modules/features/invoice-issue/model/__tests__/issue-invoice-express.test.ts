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
 * (commit) его не снимает — повтор после отказа остаётся планом first.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    saveSnapshot: vi.fn<() => Promise<boolean>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: mocks.generateDealInvoice,
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// блокеры счёта проверяются своими тестами; смарта вариантов нет — первый вариант не заводится
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
    selectHasVariantSmart: () => false,
}));
vi.mock('@/modules/entities/complect-variant', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/complect-variant')>()),
    ensureFirstVariant: () => async () => undefined,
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

const makeStore = () => {
    const base = rootStateWithVariantsAndTemplate([recordOf(1, 102, 'buh')], variantItems);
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
    cancelInvoiceIds: [],
    retry: null,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted,
});

describe('флаг экспресс-счёта в issueInvoice', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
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

    it('слепок записан, выдача отказала — флаг остаётся: повтор снова идёт планом first', async () => {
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
