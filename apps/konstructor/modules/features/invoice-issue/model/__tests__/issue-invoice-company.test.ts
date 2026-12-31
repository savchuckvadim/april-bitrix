import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import type { IBXCompany } from '@bitrix/domain';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import {
    complectVariantActions,
    complectVariantReducer,
} from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { resetEmployeeReads } from '@/modules/entities/deal';
import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import { offerDocumentReducer } from '@/modules/entities/offer-document';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { documentProviderReducer } from '@/modules/entities/provider/model/DocumentProviderSlice';
import type { SnapshotV2 } from '@/modules/entities/snapshot/model/types';
import { snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import type { DealSendRequest } from '@/modules/features/deal-send/lib/build-deal-send.util';
import type { DealAppearanceStatus } from '@/modules/features/deal-send/lib/deal-appearance.util';
import { dealSendActions, dealSendReducer } from '@/modules/features/deal-send/model/DealSendSlice';
import type { DealCreateAccepted, DealCreateRequest } from '@/modules/features/deal-send/model/deal-create.types';
import { dealSendProgress } from '@/modules/features/deal-send/model/deal-send-progress';
import {
    createDealForInvoice,
    DEAL_CREATE_PENDING_TEXT,
    INVOICE_DEAL_CREATE_WAIT_MS,
} from '@/modules/features/deal-send/model/deal-send-thunk';
import { NETWORK_ERROR_TEXT } from '@/modules/shared/lib/request-error.util';
import { initialSetsChoice } from '../../lib/invoice-sets-choice.util';
import { issueInvoice, type IssueInvoiceOutcome, type IssueInvoiceParams } from '../issue-invoice.thunk';

/**
 * «Создать сделку и выставить счёт» — экспресс-счёт из компании без сделки.
 * Сделку создаёт настоящий createDealForInvoice (та же отправка, что «Создать
 * сделку»), слепок пишет настоящий saveSnapshot через очередь записи; подменены
 * сеть бэка (deal-send, HTTP слепка, счёт), Битрикс и варианты. Проверяются
 * порядок шагов, число запросов слепка в полёте, отказы и повторы.
 */
const mocks = vi.hoisted(() => ({
    events: [] as string[],
    createDeal: vi.fn<(request: DealCreateRequest) => Promise<DealCreateAccepted>>(),
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(operationId: string) => Promise<DealSendStatusResponseDto & DealAppearanceStatus>>(),
    readDeal: vi.fn<(dealId: number) => Promise<IBXDeal | null>>(),
    snapshotRequests: [] as SnapshotV2[],
    snapshotInFlight: 0,
    snapshotMaxInFlight: 0,
    generateDealInvoice: vi.fn<(request: InvoiceGenerateRequest) => Promise<InvoiceGenerateResponse>>(),
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    hasVariantSmart: vi.fn<() => boolean>(),
    waitVariantsLoading: vi.fn<() => Promise<void>>(),
    toastError: vi.fn<(title: string, options?: { description?: string }) => void>(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: mocks.toastError, warning: vi.fn() } }));
vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('@/modules/features/deal-send/lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        createInBackground = async (request: DealCreateRequest) => {
            mocks.events.push('deal-create');
            return mocks.createDeal(request);
        };
        send = async (request: DealSendRequest) => {
            mocks.events.push('deal-update');
            return mocks.send(request);
        };
        status = mocks.status;
    },
}));
// опрос номера сделки и записи без пауз
vi.mock('@/modules/features/deal-send/lib/deal-appearance.util', async importOriginal => {
    const actual = await importOriginal<typeof import('@/modules/features/deal-send/lib/deal-appearance.util')>();
    return {
        ...actual,
        waitForDealAppearance: (...[operationId, fetchStatus, onSlow]: Parameters<typeof actual.waitForDealAppearance>) =>
            actual.waitForDealAppearance(operationId, fetchStatus, onSlow, {
                pauseMs: () => 0,
                maxAttempts: 4,
                slowAfterAttempts: 2,
                wait: () => Promise.resolve(),
            }),
    };
});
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
// HTTP слепка: запрос в полёте занимает время, считаем, сколько их одновременно
vi.mock('@/modules/entities/snapshot/lib/api/snapshot-helper', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot/lib/api/snapshot-helper')>()),
    SnapshotHelper: class {
        saveSnapshot = async (snapshot: SnapshotV2) => {
            mocks.events.push('snapshot');
            mocks.snapshotRequests.push(snapshot);
            mocks.snapshotInFlight += 1;
            mocks.snapshotMaxInFlight = Math.max(mocks.snapshotMaxInFlight, mocks.snapshotInFlight);
            await new Promise(resolve => setTimeout(resolve, 0));
            mocks.snapshotInFlight -= 1;
        };
        getSnapshot = async () => null;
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
    selectInvoiceOpenVariantId: (state: RootState) =>
        mocks.hasVariantSmart() ? state.complectVariant.openVariantSmartId : null,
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
        waitComplectVariantsLoading: () => {
            mocks.events.push('variants-list-wait');
            return mocks.waitVariantsLoading();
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
const RESPONSE = { invoiceNumber: '', savedToDeal: true, warnings: [] as string[] } as InvoiceGenerateResponse;

/** У каждого теста своя новая сделка: очередь записи слепка живёт по сделке весь модуль. */
let dealSeq = 700;
let newDealId = dealSeq;

const accepted = (): DealCreateAccepted => ({ operationId: 'op-1', skipped: [], warnings: [] });
const updated = (): DealSendResponseDto => ({ dealId: newDealId, created: false, skipped: [], operationId: 'op-2', warnings: [] });
const newDeal = (): IBXDeal => ({ ID: newDealId, TITLE: 'firma test', ASSIGNED_BY_ID: '5', COMPANY_ID: '9' }) as unknown as IBXDeal;
const written = (): DealSendStatusResponseDto & DealAppearanceStatus => ({
    operationId: 'op-1',
    dealId: newDealId,
    state: 'completed',
    done: true,
    ok: true,
    attemptsMade: 1,
    error: null,
    result: null,
});
/** Ответ бэка с текстом, как его отдаёт axios. */
const backendRefusal = (status: number, message: string) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data: { message } },
    });
const networkFailure = () => Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });

/** Компания без сделки (поиск прошёл, сделки нет): список вариантов не читался (idle), экспресс-счёт начат. */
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
    store.dispatch(
        appActions.setAppData({
            domain: fixture.app.domain,
            user,
            deal: null,
            company,
            dealId: null,
            companyDealAbsent: true,
        }),
    );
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
    invoiceDate: '2027-01-15',
    cancelInvoiceIds: [],
    retry,
    makeOperationId: () => `op-${mocks.generateDealInvoice.mock.calls.length + 1}`,
    onBuildCommitted: () => undefined,
});

/** Фоновое подтверждение создания (слепок, опрос, чтение сделки) успевает закончиться. */
const settle = async () => {
    for (let step = 0; step < 5; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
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
    dealSeq += 1;
    newDealId = dealSeq;
    mocks.events.length = 0;
    mocks.snapshotRequests.length = 0;
    mocks.snapshotInFlight = 0;
    mocks.snapshotMaxInFlight = 0;
    mocks.createDeal.mockImplementation(async () => accepted());
    mocks.send.mockImplementation(async () => updated());
    mocks.status.mockResolvedValue(written());
    mocks.readDeal.mockImplementation(async () => newDeal());
    mocks.generateDealInvoice.mockResolvedValue(RESPONSE);
});

afterEach(() => {
    vi.useRealTimers();
    dealSendProgress.reset();
});

describe('«Создать сделку и выставить счёт»: порядок шагов', () => {
    it('портал со смартом: сделка → слепок → список и первый вариант → счёт в новую сделку', async () => {
        mocks.hasVariantSmart.mockReturnValue(true);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await settle();

        expect(outcome.ok).toBe(true);
        expect(inOrder(mocks.events, ['deal-create', 'snapshot', 'variants-list', 'ensure-first', 'invoice'])).toBe(true);
        expect(creations()).toBe(1);
        const request = mocks.generateDealInvoice.mock.calls[0]?.[0];
        expect(request?.dealId).toBe(newDealId);
        expect(request?.variantSmartId).toBe(NEW_VARIANT_ID);
        expect(store.getState().app.dealId).toBe(newDealId);
        expect(store.getState().app.expressInvoice).toBe(false);
    });

    it('портал без смарта: сделка → слепок → счёт, список вариантов не читается', async () => {
        mocks.hasVariantSmart.mockReturnValue(false);
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await settle();

        expect(outcome.ok).toBe(true);
        expect(inOrder(mocks.events, ['deal-create', 'snapshot', 'invoice'])).toBe(true);
        expect(mocks.events).not.toContain('variants-list');
        expect(mocks.generateDealInvoice.mock.calls[0]?.[0]?.variantSmartId).toBeUndefined();
    });

    it.each([
        // слепок с той же сборкой, дождавшийся запроса подтверждения, не уходит: запрос один
        [true, 1],
        [false, 1],
    ])(
        'слепок новой сделки пишут двое (подтверждение создания и счёт): в полёте не больше одного запроса (смарт: %s)',
        async (hasSmart, requests) => {
            mocks.hasVariantSmart.mockReturnValue(hasSmart);
            const store = makeStore();

            await store.dispatch(issueInvoice(params()));
            await settle();

            expect(mocks.snapshotMaxInFlight).toBe(1);
            expect(mocks.snapshotRequests.length).toBe(requests);
            expect(mocks.snapshotRequests.every(snapshot => snapshot.dealId === newDealId)).toBe(true);
            expect(store.getState().snapshot.savedInSession).toBe(true);
        },
    );

    it('список вариантов новой сделки уже грузится — счёт ждёт ту же загрузку', async () => {
        mocks.hasVariantSmart.mockReturnValue(true);
        const store = makeStore();
        let finishLoading: () => void = () => undefined;
        mocks.waitVariantsLoading.mockImplementation(
            () =>
                new Promise<void>(resolve => {
                    finishLoading = () => {
                        store.dispatch(complectVariantActions.loaded({ records: [], composition: null }));
                        resolve();
                    };
                }),
        );
        // загрузку начал слушатель: список в пути, когда сделка появилась
        mocks.createDeal.mockImplementation(async () => {
            store.dispatch(complectVariantActions.loading());
            return accepted();
        });

        const running = store.dispatch(issueInvoice(params()));
        await vi.waitFor(() => expect(mocks.waitVariantsLoading).toHaveBeenCalled());
        expect(mocks.events).not.toContain('ensure-first');
        finishLoading();
        const outcome = await running;
        await settle();

        expect(outcome.ok).toBe(true);
        expect(inOrder(mocks.events, ['variants-list-wait', 'ensure-first', 'invoice'])).toBe(true);
        expect(mocks.events).not.toContain('variants-list');
    });
});

describe('«Создать сделку и выставить счёт»: отказы', () => {
    it('сделка не создалась — счёт не уходит, флаг стоит, причина — текстом бэка', async () => {
        mocks.hasVariantSmart.mockReturnValue(true);
        mocks.createDeal.mockRejectedValue(backendRefusal(409, 'Сделка уже создаётся, повторите через несколько секунд'));
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));
        await settle();

        expect(outcome.ok).toBe(false);
        expect(errorOf(outcome)).toBe(
            'Сделка не создана, счёт не выставлен: Сделка уже создаётся, повторите через несколько секунд',
        );
        expect(mocks.events).not.toContain('invoice');
        expect(store.getState().app.dealId).toBeNull();
        expect(store.getState().app.expressInvoice).toBe(true);
    });

    // форма ответила «ещё идёт» через минуту, а сделка появилась потом
    it('сделка появилась позже, поля в неё не легли — об этом говорит тост', async () => {
        vi.useFakeTimers();
        let accept: (value: DealCreateAccepted) => void = () => undefined;
        mocks.createDeal.mockImplementation(
            () =>
                new Promise(resolve => {
                    accept = resolve;
                }),
        );
        mocks.status.mockResolvedValue({ ...written(), state: 'failed', ok: false, error: 'Bitrix 500' });
        const store = makeStore();

        const running = store.dispatch(issueInvoice(params()));
        await vi.advanceTimersByTimeAsync(INVOICE_DEAL_CREATE_WAIT_MS);
        expect(errorOf(await running)).toBe(DEAL_CREATE_PENDING_TEXT);
        expect(mocks.toastError).not.toHaveBeenCalled();

        accept(accepted());
        await vi.advanceTimersByTimeAsync(10);

        expect(store.getState().app.dealId).toBe(newDealId);
        expect(mocks.toastError).toHaveBeenCalledTimes(1);
        expect(mocks.toastError.mock.lastCall?.[1]?.description).toContain('Bitrix 500');
        expect(mocks.events).not.toContain('invoice');
    });

    it('нет связи — русский текст, английского текста библиотеки нет', async () => {
        mocks.createDeal.mockRejectedValue(networkFailure());
        const store = makeStore();

        const outcome = await store.dispatch(issueInvoice(params()));

        expect(errorOf(outcome)).toBe(`Сделка не создана, счёт не выставлен: ${NETWORK_ERROR_TEXT}`);
    });

    it('повтор после неудачного создания: та же попытка (requestKey), сделка создаётся и счёт выставляется', async () => {
        mocks.hasVariantSmart.mockReturnValue(false);
        mocks.createDeal.mockRejectedValueOnce(networkFailure());
        const store = makeStore();

        const failed = await store.dispatch(issueInvoice(params()));
        expect(failed.ok).toBe(false);
        const second = await store.dispatch(issueInvoice(params(failed.ok ? null : failed.retry)));
        await settle();

        expect(second.ok).toBe(true);
        const [first, again] = mocks.createDeal.mock.calls.map(([request]) => request);
        expect(first?.requestKey).toBeTruthy();
        expect(again?.requestKey).toBe(first?.requestKey);
        expect(store.getState().app.dealId).toBe(newDealId);
    });

    it.each([true, false])(
        'сделка создана, счёт отказал — повтор deal-send на создание не шлёт, счёт идёт в созданную сделку (смарт: %s)',
        async hasSmart => {
            mocks.hasVariantSmart.mockReturnValue(hasSmart);
            mocks.generateDealInvoice.mockRejectedValueOnce(backendRefusal(400, 'Счёт по этому набору уже выставлен'));
            const store = makeStore();

            const failed = await store.dispatch(issueInvoice(params()));
            await settle();

            expect(failed.ok).toBe(false);
            expect(errorOf(failed)).toBe('Сделка создана, счёт не выставлен: Счёт по этому набору уже выставлен');
            expect(store.getState().app.dealId).toBe(newDealId);
            expect(store.getState().app.expressInvoice).toBe(true);

            const second = await store.dispatch(issueInvoice(params(failed.ok ? null : failed.retry)));
            await settle();

            expect(second.ok).toBe(true);
            expect(creations()).toBe(1);
            expect(mocks.generateDealInvoice).toHaveBeenCalledTimes(2);
            expect(mocks.generateDealInvoice.mock.calls[1]?.[0]?.dealId).toBe(newDealId);
            expect(store.getState().app.expressInvoice).toBe(false);
        },
    );

    it('повтор до чтения созданной сделки — подписант менеджер, окна «Документ будет подписан вами» нет', async () => {
        mocks.hasVariantSmart.mockReturnValue(false);
        // созданная сделка из Битрикса не прочиталась: setDeal не будет
        mocks.readDeal.mockResolvedValue(null);
        mocks.generateDealInvoice.mockRejectedValueOnce(backendRefusal(400, 'Счёт не выставлен'));
        const store = makeStore();

        await store.dispatch(issueInvoice(params()));
        await settle();
        expect(store.getState().app.bitrix.deal).toBeNull();
        // тело изменилось: новая отправка, подписант снимается заново
        const second = await store.dispatch(issueInvoice(params(null)));

        expect(second.ok).toBe(true);
        expect(store.getState().app.signerConfirm).toBeNull();
        expect(mocks.generateDealInvoice.mock.calls[1]?.[0]?.manager.name).toBe('Пётр Открывший');
    });
});

describe('createDealForInvoice', () => {
    it('сделки нет за 60 с — ответ «создание ещё идёт»; появилась позже — приложение получает её само', async () => {
        vi.useFakeTimers();
        let accept: (value: DealCreateAccepted) => void = () => undefined;
        mocks.createDeal.mockImplementation(
            () =>
                new Promise(resolve => {
                    accept = resolve;
                }),
        );
        const store = makeStore();

        const running = store.dispatch(createDealForInvoice());
        await vi.advanceTimersByTimeAsync(INVOICE_DEAL_CREATE_WAIT_MS);
        const outcome = await running;

        expect(outcome).toMatchObject({ ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true });
        expect(store.getState().app.dealId).toBeNull();

        accept(accepted());
        await vi.advanceTimersByTimeAsync(10);
        expect(store.getState().app.dealId).toBe(newDealId);
    });

    it('отправка сделки уже идёт — вторая не начинается, ответ «создание ещё идёт»', async () => {
        const store = makeStore();
        store.dispatch(dealSendActions.started({ requestKey: 'key-1' }));

        const outcome = await store.dispatch(createDealForInvoice());

        expect(outcome).toMatchObject({ ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true });
        expect(mocks.createDeal).not.toHaveBeenCalled();
    });

    it('сделка уже есть — ничего не создаёт', async () => {
        const store = makeStore();
        store.dispatch(appActions.setDealId(42));

        const outcome = await store.dispatch(createDealForInvoice());

        expect(outcome).toMatchObject({ ok: true, dealId: 42 });
        expect(mocks.createDeal).not.toHaveBeenCalled();
    });
});
