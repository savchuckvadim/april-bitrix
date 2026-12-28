import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { setupDealAssigneeListener } from '@/modules/app/model/listeners/deal-assignee.listener';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '@/modules/entities/deal';
import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import {
    offerDocumentActions,
    offerDocumentReducer,
    selectDealInvoiceNumber,
} from '@/modules/entities/offer-document';
import { recordOf, variantItems } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { Portal } from '@/modules/entities/portal';
import { documentProviderReducer, documentProvidertAC } from '@/modules/entities/provider/model/DocumentProviderSlice';
import { snapshotActions, snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { initialSetsChoice } from '../../lib/invoice-sets-choice.util';
import { issueInvoice, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * «Выставить счёт»: менеджер счёта (снимок журнала) — ответственный сделки.
 * Пока он читается, счёт не уходит; не прочитался — окно подписи. Повтор после обрыва идёт с менеджером
 * первого нажатия: прочитанный между попытками ответственный не меняет тело и
 * ключ операции, и второй счёт не выдаётся.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    saveSnapshot: vi.fn<() => Promise<boolean>>(),
    saveDealIfChanged: vi.fn(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/entities/deal-invoice', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal-invoice')>()),
    generateDealInvoice: mocks.generateDealInvoice,
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// блокеры счёта проверяются своими тестами: здесь важен только подписант
vi.mock('../invoice-issue.selectors', async importOriginal => ({
    ...(await importOriginal<typeof import('../invoice-issue.selectors')>()),
    selectInvoiceIssueBlocker: () => null,
}));
// фоновое сохранение сделки проверяют тесты deal-send: здесь важно, когда его просят
vi.mock('@/modules/features/deal-send', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/features/deal-send')>()),
    saveDealIfChanged: () => {
        mocks.saveDealIfChanged();
        return () => undefined;
    },
}));
// сеть слепка не нужна: ответ записи сборки задаёт тест
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => mocks.saveSnapshot(),
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная', EMAIL: 'anna@april.ru' } as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const RESPONSE = { invoiceNumber: '120', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;
type DealField = NonNullable<Portal['bitrixDeal']>['bitrixfields'][number];
const NUMBER_FIELD = { code: 'invoice_number', bitrixId: 'INV_NUMBER', type: 'string', items: [] } as unknown as DealField;

const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    const promise = new Promise<T>(res => {
        resolve = res;
    });
    return { promise, resolve };
};

const flush = async () => {
    for (let step = 0; step < 5; step += 1) await Promise.resolve();
};

/** `dealFields` — поля сделки портала поверх общих. */
const makeStore = (dealFields: DealField[] = []) => {
    const state = rootStateWithVariantsAndTemplate([recordOf(1, 102, 'buh')], variantItems);
    const portal = state.portal.current!;
    const bitrixfields = [...(portal.bitrixDeal?.bitrixfields ?? []), ...dealFields];
    const base = {
        ...state,
        portal: { ...state.portal, current: { ...portal, bitrixDeal: { ...portal.bitrixDeal!, bitrixfields } } },
    };
    const listenerMiddleware = createListenerMiddleware();
    setupDealAssigneeListener(listenerMiddleware);
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            snapshot: snapshotReducer(current.snapshot, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    const { app } = base;
    store.dispatch(
        appActions.setAppData({ domain: app.domain, user, deal: DEAL, company: app.bitrix.company, dealId: app.dealId }),
    );
    return store;
};

const params = (patch: Partial<IssueInvoiceParams> = {}): IssueInvoiceParams => ({
    plan: 'current',
    targetVariantSmartId: null,
    choice: initialSetsChoice(),
    format: 'pdf',
    withStamps: true,
    invoiceNumber: '',
    invoiceDate: '2027-01-15',
    cancelInvoiceIds: [],
    retry: null,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted: () => undefined,
    ...patch,
});

const sent = (call: number) => mocks.generateDealInvoice.mock.calls[call]?.[0];

describe('счёт: подписант — ответственный сделки', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('пока ответственный читается, счёт не уходит; ушёл — с ответственным в менеджере', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
        const store = makeStore();

        const pending = store.dispatch(issueInvoice(params()));
        await flush();
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();

        read.resolve([assignee]);
        const outcome = await pending;
        expect(outcome.ok).toBe(true);
        expect(sent(0)?.manager.name).toBe('Анна Ответственная');
        // кто выставляет — по-прежнему текущий пользователь: сервер сверяет его с сессией
        expect(sent(0)?.requesterUserId).toBe('5');
    });

    it('повтор после обрыва — тот же менеджер и тот же ключ, хотя ответственный прочитался между попытками', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockRejectedValue(new Error('network'));
        mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore();

        const first = store.dispatch(issueInvoice(params()));
        await vi.runAllTimersAsync();
        // ответственный не прочитался: счёт ждёт ответа в окне подписи
        expect(store.getState().app.signerConfirm).toEqual({ signerName: 'Пётр Открывший' });
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();
        store.dispatch(appActions.signerConfirmAnswered('self'));
        const failed = await first;
        expect(failed.ok).toBe(false);
        expect(sent(0)?.manager.name).toBe('Пётр Открывший');
        const retry = failed.ok ? null : failed.retry;
        expect(retry?.slot).not.toBeNull();

        // между попытками ответственный прочитался
        store.dispatch(appActions.assigneeLoaded(assignee));
        mocks.generateDealInvoice.mockResolvedValueOnce(RESPONSE);

        const second = await store.dispatch(issueInvoice(params({ retry })));
        expect(second.ok).toBe(true);
        expect(sent(1)?.manager).toEqual(sent(0)?.manager);
        expect(sent(1)?.operationId).toBe(sent(0)?.operationId);
    });

    it('срок оплаты из формы уходит в счёт; сменили его после обрыва — это новая отправка', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        mocks.generateDealInvoice.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore();
        const failed = await store.dispatch(issueInvoice(params()));
        expect(sent(0)?.invoice.invoiceDate).toBe('2027-01-15');

        mocks.generateDealInvoice.mockResolvedValueOnce(RESPONSE);
        const retry = failed.ok ? null : failed.retry;
        await store.dispatch(issueInvoice(params({ retry, invoiceDate: '2027-02-01' })));
        expect(sent(1)?.invoice.invoiceDate).toBe('2027-02-01');
        expect(sent(1)?.operationId).not.toBe(sent(0)?.operationId);
        expect(store.getState().offerDocument.invoice.invoiceDate).toBe('2027-02-01');
    });
});

describe('поставщика сменили, пока счёт готовился', () => {
    const NUMBER = '101';
    const REFUSAL = 'Поставщика сменили, пока готовился счёт. Сформируйте ещё раз.';

    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        mocks.getByIds.mockResolvedValue([assignee]);
        mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
    });

    /** Номер 101 взят для текущего поставщика (id 1). */
    const makeOwnedStore = () => {
        const store = makeStore([NUMBER_FIELD]);
        store.dispatch(snapshotActions.invoiceNumberOwned({ number: NUMBER, providerId: '1' }));
        return store;
    };
    const chooseOther = (store: ReturnType<typeof makeStore>) =>
        store.dispatch(
            documentProvidertAC.setFetched({
                providers: [{ ...store.getState().documentProvider.current!, id: '2', name: 'Другой' }],
                currentId: '2',
            }),
        );

    it('ждали ответственного: сборка не пишется, счёт не уходит, номер остаётся за прежним', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReset().mockReturnValueOnce(read.promise);
        const store = makeOwnedStore();

        const pending = store.dispatch(issueInvoice(params({ plan: 'first', invoiceNumber: NUMBER })));
        await flush();
        chooseOther(store);
        read.resolve([assignee]);

        expect(await pending).toEqual({ ok: false, error: REFUSAL, retry: null });
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: NUMBER, providerId: '1' });
    });

    it('писалась сборка: счёт не уходит, номер остаётся за прежним', async () => {
        const saving = deferred<boolean>();
        mocks.saveSnapshot.mockReturnValueOnce(saving.promise);
        const store = makeOwnedStore();

        const pending = store.dispatch(issueInvoice(params({ plan: 'first', invoiceNumber: NUMBER })));
        await vi.waitFor(() => expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1));
        chooseOther(store);
        saving.resolve(true);

        expect(await pending).toMatchObject({ ok: false, error: REFUSAL });
        expect(mocks.generateDealInvoice).not.toHaveBeenCalled();
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: NUMBER, providerId: '1' });
    });

    it('запрос уже ушёл: счёт выдан, номер — поставщика из запроса', async () => {
        const answer = deferred<InvoiceGenerateResponse>();
        mocks.generateDealInvoice.mockReset().mockReturnValueOnce(answer.promise);
        const store = makeOwnedStore();

        const pending = store.dispatch(issueInvoice(params()));
        await vi.waitFor(() => expect(mocks.generateDealInvoice).toHaveBeenCalledTimes(1));
        chooseOther(store);
        answer.resolve(RESPONSE);

        expect((await pending).ok).toBe(true);
        expect(store.getState().snapshot.invoiceNumberOwner).toEqual({ number: '120', providerId: '1' });
    });
});

describe('номер выданного счёта на экране КП', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        mocks.getByIds.mockResolvedValue([assignee]);
        mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
    });

    const issueWithOfferNumber = async (invoiceNumber: string) => {
        const store = makeStore();
        const { recipient } = store.getState().offerDocument;
        store.dispatch(offerDocumentActions.setDefaults({ recipient, invoice: { invoiceNumber } }));
        await store.dispatch(issueInvoice(params()));
        return store.getState();
    };

    it('поле пустое: показывает номер, который присвоил сервер', async () => {
        const state = await issueWithOfferNumber('');
        expect(state.offerDocument.invoice.invoiceNumber).toBe('120');
        expect(state.offerDocument.invoiceNumberProviderId).toBe(state.documentProvider.current?.id);
        expect(state.snapshot.invoiceNumberOwner).toEqual({
            number: '120',
            providerId: state.documentProvider.current?.id,
        });
    });

    it('сервер записал номер в сделку: второй записи нет', async () => {
        const store = makeStore([NUMBER_FIELD]);
        await store.dispatch(issueInvoice(params()));
        expect(selectDealInvoiceNumber(store.getState())).toBe('120');
        expect(mocks.updateDeal).not.toHaveBeenCalled();
    });

    it('сервер номер в поле сделки не записал: пишем отсюда', async () => {
        mocks.generateDealInvoice.mockResolvedValue({
            ...RESPONSE,
            warnings: ['Номер № 120 не записан в поле сделки: не записано: QUERY_LIMIT_EXCEEDED'],
        });
        const store = makeStore([NUMBER_FIELD]);
        await store.dispatch(issueInvoice(params()));
        expect(mocks.updateDeal).toHaveBeenCalledWith(store.getState().app.dealId, 'UF_CRM_INV_NUMBER', '120');
        await vi.waitFor(() => expect(selectDealInvoiceNumber(store.getState())).toBe('120'));
    });

    it('номер ввёл менеджер, запись в сделку сорвалась: счёт выдан, форма узнаёт о сбое', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.generateDealInvoice.mockResolvedValue({ ...RESPONSE, invoiceNumber: '77' });
        const writing = deferred<void>();
        mocks.updateDeal.mockReturnValue(writing.promise.then(() => Promise.reject(new Error('Network Error'))));
        const store = makeStore([NUMBER_FIELD]);

        // счёт записи не ждёт: ответ уже здесь, а запись ещё идёт
        const outcome = await store.dispatch(issueInvoice(params({ invoiceNumber: '77' })));
        expect(outcome.ok).toBe(true);
        writing.resolve();
        expect(outcome.ok && (await outcome.isNumberSaved)).toBe(false);
    });

    it('менеджер ввёл на экране КП свой номер: он остаётся', async () => {
        const state = await issueWithOfferNumber('СВОЙ-7');
        expect(state.offerDocument.invoice.invoiceNumber).toBe('СВОЙ-7');
    });
});

describe('счёт и сделка: товары пишутся в фоне после выдачи', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        mocks.getByIds.mockResolvedValue([assignee]);
    });

    it('счёт выдан — сохранение сделки попрошено один раз и уже после запроса счёта', async () => {
        mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(outcome.ok).toBe(true);
        expect(mocks.saveDealIfChanged).toHaveBeenCalledTimes(1);
        // до счёта ничего не ждём: окно смены поставщика прежнее
        expect(mocks.saveDealIfChanged.mock.invocationCallOrder[0]).toBeGreaterThan(
            mocks.generateDealInvoice.mock.invocationCallOrder[0] ?? Infinity,
        );
    });

    it('счёт не выдан — сделку не трогаем', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.generateDealInvoice.mockRejectedValue(new Error('Сервер недоступен'));
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(outcome.ok).toBe(false);
        expect(mocks.saveDealIfChanged).not.toHaveBeenCalled();
    });
});
