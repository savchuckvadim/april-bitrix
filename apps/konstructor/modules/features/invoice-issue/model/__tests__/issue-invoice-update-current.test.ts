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
import { issueInvoice, type IssueInvoiceOutcome, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * «Изменить текущий вариант и выставить» (план update-current): правки формы
 * становятся сборкой открытого варианта — слепок и запись варианта ждутся до
 * запроса счёта, счёт привязан к этому варианту, прежний неоплаченный счёт
 * аннулируется вместе с выдачей. Сеть, слепок и запись варианта подменены.
 */
const mocks = vi.hoisted(() => ({
    events: [] as string[],
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    saveSnapshot: vi.fn<(options?: { variantsWrittenByCaller?: boolean }) => Promise<boolean>>(),
    syncOpenVariant: vi.fn<() => Promise<boolean>>(),
    createVariant: vi.fn<() => Promise<void>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: async (request: InvoiceGenerateRequest) => {
        mocks.events.push('invoice');
        return mocks.generateDealInvoice(request);
    },
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
    selectHasVariantSmart: () => true,
    selectInvoiceOpenVariantId: (state: RootState) => state.complectVariant.openVariantSmartId,
}));
vi.mock('@/modules/entities/complect-variant', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/complect-variant')>()),
    syncOpenComplectVariant: () => async () => {
        mocks.events.push('variant-write');
        return mocks.syncOpenVariant();
    },
    createComplectVariant: () => async () => {
        mocks.events.push('variant-create');
        await mocks.createVariant();
    },
}));
// товары сделки фоном после выдачи: сеть не нужна
vi.mock('@/modules/features/deal-send', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/features/deal-send')>()),
    saveDealIfChanged: () => () => undefined,
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: (options?: { variantsWrittenByCaller?: boolean }) => async () => {
        mocks.events.push(options?.variantsWrittenByCaller ? 'snapshot(variant by caller)' : 'snapshot');
        return mocks.saveSnapshot(options);
    },
}));

const OPEN_VARIANT = 102;
const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '5' } as unknown as IBXDeal;
const RESPONSE = { invoiceNumber: '', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;

/** Сделка со смартом вариантов, вариант 102 открыт; `recordComplect` — комплект в записи варианта. */
const makeStore = (recordComplect = 'buh') => {
    const base = rootStateWithVariantsAndTemplate([recordOf(1, OPEN_VARIANT, recordComplect)], variantItems, undefined, {
        openVariantSmartId: OPEN_VARIANT,
    });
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
    return store;
};

const params = (patch: Partial<IssueInvoiceParams> = {}): IssueInvoiceParams => ({
    plan: 'update-current',
    targetVariantSmartId: OPEN_VARIANT,
    choice: initialSetsChoice(),
    format: 'pdf',
    withStamps: true,
    invoiceNumber: '',
    invoiceDate: '2027-01-15',
    cancelInvoiceIds: [],
    retry: null,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted: () => mocks.events.push('commit'),
    ...patch,
});

const sent = (call: number) => mocks.generateDealInvoice.mock.calls[call]?.[0];
const errorOf = (outcome: IssueInvoiceOutcome) => (outcome.ok ? '' : outcome.error);

beforeEach(() => {
    vi.resetAllMocks();
    resetEmployeeReads();
    mocks.events.length = 0;
    mocks.saveSnapshot.mockResolvedValue(true);
    mocks.syncOpenVariant.mockResolvedValue(true);
    mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
});

describe('«Изменить текущий вариант и выставить»', () => {
    it('слепок → commit → запись варианта → счёт к тому же варианту; нового варианта нет', async () => {
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(outcome.ok).toBe(true);
        // commit сразу после слепка, как у first: слепок сделки на сервере уже правленый
        expect(mocks.events).toEqual(['snapshot(variant by caller)', 'commit', 'variant-write', 'invoice']);
        expect(sent(0)?.variantSmartId).toBe(OPEN_VARIANT);
        expect(mocks.createVariant).not.toHaveBeenCalled();
    });

    it('прежний неоплаченный счёт аннулируется вместе с выдачей', async () => {
        const store = makeStore();

        await store.dispatch(issueInvoice(params({ cancelInvoiceIds: ['inv-old'] })));

        expect(sent(0)?.cancelInvoiceIds).toEqual(['inv-old']);
    });

    it('отказ записи варианта: слепок записан и сборка формы уже нынешняя, счёт не выставлен', async () => {
        mocks.syncOpenVariant.mockResolvedValue(false);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(outcome.ok).toBe(false);
        expect(errorOf(outcome)).toMatch(/^Вариант не записан: .+\. Правки сохранены в сделке, счёт не выставлен/);
        // уход с формы ничего не откатывает: память совпадает со слепком сделки на сервере
        expect(mocks.events).toEqual(['snapshot(variant by caller)', 'commit', 'variant-write']);
        // запроса счёта не было: повтора с ключом нет, следующее нажатие — новое
        expect(outcome.ok ? null : outcome.retry).toBeNull();
    });

    it('после отказа записи варианта «Выставить счёт» (план как есть) допишет вариант и выставит счёт', async () => {
        mocks.syncOpenVariant.mockResolvedValueOnce(false);
        // запись варианта отстала от сборки: в ней прежний комплект
        const store = makeStore('ur');
        await store.dispatch(issueInvoice(params()));

        mocks.events.length = 0;
        const second = await store.dispatch(issueInvoice(params({ plan: 'current' })));

        expect(second.ok).toBe(true);
        expect(mocks.events).toEqual(['snapshot(variant by caller)', 'variant-write', 'invoice']);
        expect(sent(0)?.variantSmartId).toBe(OPEN_VARIANT);
    });

    it('счёт отказал после записи варианта: повтор с теми же счетами к аннулированию идёт тем же ключом операции', async () => {
        mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore();

        const failed = await store.dispatch(issueInvoice(params({ cancelInvoiceIds: ['inv-old'] })));
        const retry = failed.ok ? null : failed.retry;
        expect(retry?.slot).not.toBeNull();

        // форма показывает «как есть», отметка закреплена при нажатии: тело то же
        const second = await store.dispatch(issueInvoice(params({ plan: 'current', retry, cancelInvoiceIds: ['inv-old'] })));

        expect(second.ok).toBe(true);
        expect(sent(1)?.cancelInvoiceIds).toEqual(['inv-old']);
        expect(sent(1)?.operationId).toBe(sent(0)?.operationId);
    });

    it('без закреплённой отметки повтор ушёл бы с другим телом и новым ключом — второй счёт на бэке', async () => {
        mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore();

        const failed = await store.dispatch(issueInvoice(params({ cancelInvoiceIds: ['inv-old'] })));
        const retry = failed.ok ? null : failed.retry;
        await store.dispatch(issueInvoice(params({ plan: 'current', retry, cancelInvoiceIds: [] })));

        expect(sent(1)?.operationId).not.toBe(sent(0)?.operationId);
    });

    it('слепок не записался — ни варианта, ни счёта', async () => {
        mocks.saveSnapshot.mockResolvedValue(false);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(outcome.ok).toBe(false);
        expect(errorOf(outcome)).toMatch(/^Сборка не сохранена/);
        expect(mocks.events).toEqual(['snapshot(variant by caller)']);
    });

    it('вариант записан, счёт отказал — повтор тем же планом без второй записи варианта', async () => {
        mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore();

        const failed = await store.dispatch(issueInvoice(params()));
        expect(failed.ok).toBe(false);
        const retry = failed.ok ? null : failed.retry;
        expect(retry?.plan).toBe('update-current');
        expect(retry?.variantCreated).toBe(true);
        expect(retry?.variantSmartId).toBe(OPEN_VARIANT);

        mocks.events.length = 0;
        // форма после commit показывает «как есть»: повтор всё равно идёт замороженным планом
        const second = await store.dispatch(issueInvoice(params({ plan: 'current', retry })));

        expect(second.ok).toBe(true);
        expect(mocks.events).toEqual(['invoice']);
        expect(sent(1)?.variantSmartId).toBe(OPEN_VARIANT);
        expect(sent(1)?.operationId).toBe(sent(0)?.operationId);
    });

    it('«Сохранить как новый вариант» прежний вариант не пишет: заводит новый', async () => {
        mocks.createVariant.mockResolvedValue(undefined);
        const store = makeStore();

        await store.dispatch(issueInvoice(params({ plan: 'new-variant', targetVariantSmartId: null })));

        expect(mocks.events[0]).toBe('variant-create');
        expect(mocks.events).not.toContain('variant-write');
    });
});
