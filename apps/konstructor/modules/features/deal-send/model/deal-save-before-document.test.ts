import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { recordOf, variantItems } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { KRow } from '@/modules/entities/row-set';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import type { DealWriteOutcome } from '../lib/deal-write-status.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { dealSendProgress } from './deal-send-progress';
import {
    DOCUMENT_DEAL_SAVE_WAIT_MS,
    isSentBuildCurrent,
    saveDealBeforeDocument,
    saveDealInBackground,
    selectIsDealNotSaved,
    sendDeal,
} from './deal-send-thunk';
import { isDealSaveNeeded, isDealWriteNeeded, takeSavedBuild } from './saved-build';

/**
 * Шаг перед документом с уходом в сделку: узкое правило (только то, что
 * deal-send пишет в сделку); документ ждёт только ответа POST deal-send, не
 * дольше предела; слепок и опрос записи — в фоне; сбой документ не
 * останавливает; сделку без номера шаг не создаёт. Сеть, слепок и опрос подменены.
 */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    saveSnapshot: vi.fn<() => Promise<boolean>>(),
    waitForDealWrite: vi.fn<(operationId: string) => Promise<DealWriteOutcome>>(),
}));

vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = mocks.send;
        status = vi.fn();
    },
}));
vi.mock('../lib/deal-write-status.util', async importOriginal => ({
    ...(await importOriginal<typeof import('../lib/deal-write-status.util')>()),
    waitForDealWrite: (operationId: string) => mocks.waitForDealWrite(operationId),
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: (): AppThunk<Promise<boolean>> => () => mocks.saveSnapshot(),
}));

const OK_RESPONSE: DealSendResponseDto = { dealId: 129487, created: false, skipped: [] };
/** Запись встала в очередь бэка: итог узнаётся опросом. */
const QUEUED_RESPONSE: DealSendResponseDto = { ...OK_RESPONSE, operationId: 'op-1' };

/** Правки менеджера на экранах перед документом: тестовые действия стора. */
const EDIT = {
    /** Другой Word-шаблон КП */
    template: 'test/edit-template',
    /** Другой стиль PDF-КП */
    pdfStyle: 'test/edit-pdf-style',
    /** Черновик отчёта о поставке */
    supplyDraft: 'test/edit-supply-draft',
    /** Количество главной строки — товарные строки сделки */
    quantity: 'test/edit-quantity',
    /** Договор главной строки: абонентский год → лицензионный год, другое поле «Тип договора» */
    contract: 'test/edit-contract',
} as const;

const editMain = (state: RootState, edit: (row: KRow) => KRow): RootState => ({
    ...state,
    rowSet: {
        ...state.rowSet,
        general: {
            ...state.rowSet.general,
            rows: state.rowSet.general.rows.map(row => (row.role === 'main' ? edit(row) : row)),
        },
    },
});

const applyEdit = (state: RootState, action: UnknownAction): RootState => {
    switch (action.type) {
        case EDIT.template:
            return { ...state, snapshot: { ...state.snapshot, templateId: 77 } };
        case EDIT.pdfStyle:
            return {
                ...state,
                offerPdf: { origin: 'user', prefs: { ...state.offerPdf.prefs, templateCode: 'iskra' } },
            };
        case EDIT.supplyDraft:
            return { ...state, supplyReport: { ...state.supplyReport, draft: { comment: 'привезти в пятницу' } } };
        case EDIT.quantity:
            return editMain(state, row => ({ ...row, price: { ...row.price, quantity: row.price.quantity + 2 } }));
        case EDIT.contract:
            return editMain(state, row => ({ ...row, refs: { ...row.refs, contractCode: 'licYear' } }));
        default:
            return state;
    }
};

/** Сделка с одним вариантом (не открыт): сборке нечего ждать, кроме самой записи. */
const dealState = (): RootState => rootStateWithVariants([recordOf(1, 101, 'buh')], variantItems);

const makeStore = (state: RootState = dealState()) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState =>
            applyEdit({ ...current, dealSend: dealSendReducer(current.dealSend, action) }, action),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
type Store = ReturnType<typeof makeStore>;

/** Сделка уже сохранена этой сессией именно с этой сборкой. */
const savedStore = () => {
    const state = dealState();
    const store = makeStore(state);
    store.dispatch(dealSendActions.saved(takeSavedBuild(state)));
    return store;
};

const deferred = <T,>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(done => {
        resolve = done;
    });
    return { promise, resolve };
};

/** Запускает шаг и отслеживает, закончился ли он. */
const runStep = (store: Store) => {
    const run = { done: false, promise: Promise.resolve() };
    run.promise = store.dispatch(saveDealBeforeDocument()).then(() => {
        run.done = true;
    });
    return run;
};

const flush = async () => {
    for (let step = 0; step < 10; step += 1) await Promise.resolve();
};

const settled = (store: Store) =>
    vi.waitFor(() => expect(store.getState().dealSend.status).not.toBe('sending'));

beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.send.mockResolvedValue(OK_RESPONSE);
    mocks.saveSnapshot.mockResolvedValue(true);
    mocks.waitForDealWrite.mockResolvedValue({ kind: 'written' });
});

afterEach(() => {
    vi.useRealTimers();
    // ход отправок живёт в модуле: тест не наследует номера и ожидания соседа
    dealSendProgress.reset();
});

describe('isSentBuildCurrent — вести ли к документам после сохранения', () => {
    beforeEach(() => {
        mocks.send.mockResolvedValue(QUEUED_RESPONSE);
    });

    // медленный Битрикс менеджера не держит: запись закончится сама
    it.each(['written', 'pending', 'unknown'] as const)('сборку не правили, итог записи %s — «да»', async kind => {
        const store = makeStore();
        mocks.waitForDealWrite.mockResolvedValue({ kind });

        expect(await store.dispatch(sendDeal())).toBe(true);

        expect(store.dispatch(isSentBuildCurrent())).toBe(true);
    });

    it.each(['written', 'pending', 'unknown'] as const)(
        'сборку поправили, пока шла отправка, итог записи %s — «нет»',
        async kind => {
            const store = makeStore();
            mocks.waitForDealWrite.mockImplementation(async () => {
                store.dispatch({ type: EDIT.quantity });
                return { kind };
            });

            expect(await store.dispatch(sendDeal())).toBe(true);

            expect(store.dispatch(isSentBuildCurrent())).toBe(false);
        },
    );

    // предупреждение висит у кнопки сохранения: на «Документе» его не видно
    it('в сделке более позднее сохранение — «нет», менеджер видит предупреждение', async () => {
        const store = makeStore();
        mocks.waitForDealWrite.mockResolvedValue({ kind: 'superseded' });

        expect(await store.dispatch(sendDeal())).toBe(true);

        expect(store.dispatch(isSentBuildCurrent())).toBe(false);
        expect(store.getState().dealSend.warnings).toHaveLength(1);
    });

    it('неподтверждённую запись повторит шаг перед документом', async () => {
        const store = makeStore();
        mocks.waitForDealWrite.mockResolvedValue({ kind: 'pending' });

        await store.dispatch(sendDeal());
        await store.dispatch(saveDealBeforeDocument());

        expect(mocks.send).toHaveBeenCalledTimes(2);
    });
});

describe('saveDealBeforeDocument — когда сохранять', () => {
    it('в этой сессии сделка ещё не сохранялась — сохраняется', async () => {
        const store = makeStore();

        await store.dispatch(saveDealBeforeDocument());
        await settled(store);

        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', failure: null });
        expect(isDealWriteNeeded(store.getState())).toBe(false);
    });

    it('ничего не менялось с подтверждённого сохранения — запросов нет', async () => {
        const store = savedStore();

        expect(await store.dispatch(saveDealBeforeDocument())).toBe(false);

        expect(mocks.send).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });

    it.each([
        ['Word-шаблон КП', EDIT.template],
        ['стиль PDF-КП', EDIT.pdfStyle],
        ['черновик отчёта о поставке', EDIT.supplyDraft],
    ])('сменили %s — в сделку это не пишется, deal-send не уходит', async (_title, type) => {
        const store = savedStore();
        store.dispatch({ type });
        // «Далее» и галочка по-прежнему видят правку: широкое правило не тронуто
        expect(isDealSaveNeeded(store.getState())).toBe(true);

        await store.dispatch(saveDealBeforeDocument());

        expect(mocks.send).not.toHaveBeenCalled();
    });

    it.each([
        ['количество главной строки (товарные строки)', EDIT.quantity],
        ['договор главной строки (тип договора)', EDIT.contract],
    ])('сменили %s — deal-send уходит', async (_title, type) => {
        const store = savedStore();
        store.dispatch({ type });
        expect(isDealWriteNeeded(store.getState())).toBe(true);

        await store.dispatch(saveDealBeforeDocument());
        await settled(store);

        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сделки нет (работа из компании) — шаг её не создаёт', async () => {
        const state = dealState();
        const store = makeStore({ ...state, app: { ...state.app, dealId: null } });

        await store.dispatch(saveDealBeforeDocument());

        expect(mocks.send).not.toHaveBeenCalled();
        expect(store.getState().dealSend.status).toBe('idle');
    });
});

describe('saveDealBeforeDocument — документ ждёт только ответа POST deal-send', () => {
    it('бэк ответил на POST — шаг готов, слепок и опрос записи идут в фоне', async () => {
        const snapshot = deferred<boolean>();
        const write = deferred<DealWriteOutcome>();
        mocks.send.mockResolvedValue(QUEUED_RESPONSE);
        mocks.saveSnapshot.mockReturnValue(snapshot.promise);
        mocks.waitForDealWrite.mockReturnValue(write.promise);
        const store = makeStore();

        await store.dispatch(saveDealBeforeDocument());

        // слепок deal-send ещё пишется, опроса ещё нет: документ их не ждал
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(mocks.waitForDealWrite).not.toHaveBeenCalled();
        expect(store.getState().dealSend).toMatchObject({ status: 'sending', phase: 'request' });

        snapshot.resolve(true);
        await vi.waitFor(() => expect(store.getState().dealSend.phase).toBe('write'));
        write.resolve({ kind: 'written' });
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', failure: null });
        expect(isDealSaveNeeded(store.getState())).toBe(false);
    });

    it('пока бэк не ответил на POST — документ ждёт', async () => {
        const answer = deferred<DealSendResponseDto>();
        mocks.send.mockReturnValue(answer.promise);
        const store = makeStore();

        const step = runStep(store);
        await flush();
        expect(step.done).toBe(false);

        answer.resolve(OK_RESPONSE);
        await step.promise;
        expect(step.done).toBe(true);
        await settled(store);
    });

    it(`бэк молчит — через ${DOCUMENT_DEAL_SAVE_WAIT_MS} мс документ выдаётся, следующий документ ту же отправку не ждёт`, async () => {
        vi.useFakeTimers();
        const answer = deferred<DealSendResponseDto>();
        mocks.send.mockReturnValue(answer.promise);
        const store = makeStore();

        const step = runStep(store);
        await vi.advanceTimersByTimeAsync(DOCUMENT_DEAL_SAVE_WAIT_MS - 1);
        expect(step.done).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(step.done).toBe(true);
        expect(store.getState().dealSend.status).toBe('sending');

        // второй документ при том же зависшем POST: отпускается сразу
        const second = runStep(store);
        await flush();
        expect(second.done).toBe(true);
        expect(mocks.send).toHaveBeenCalledTimes(1);

        // ответ пришёл позже — отправка доходит до конца сама
        vi.useRealTimers();
        answer.resolve(OK_RESPONSE);
        await settled(store);
        expect(store.getState().dealSend.status).toBe('done');
    });

    it('POST упал — шаг не бросает, документ выдаётся, причина висит объявлением', async () => {
        mocks.send.mockRejectedValue(new Error('Network Error'));
        const store = makeStore();

        await expect(store.dispatch(saveDealBeforeDocument())).resolves.toBe(true);

        expect(store.getState().dealSend).toMatchObject({ status: 'error', failure: 'Network Error' });
        expect(selectIsDealNotSaved(store.getState())).toBe(true);
    });

    it('в состоянии нет сведений об отправке — шаг не роняет документ', async () => {
        const broken = { ...dealState(), dealSend: undefined } as unknown as RootState;

        await expect(saveDealBeforeDocument()(vi.fn(), () => broken, undefined)).resolves.toBe(true);
        expect(mocks.send).not.toHaveBeenCalled();
    });
});

describe('saveDealBeforeDocument — отправка уже идёт («Далее» на «Ценах»)', () => {
    it('пишет то же — повтора нет, документ ждёт ответа идущей отправки', async () => {
        const answer = deferred<DealSendResponseDto>();
        mocks.send.mockReturnValueOnce(answer.promise);
        const store = makeStore();
        store.dispatch(saveDealInBackground());

        const step = runStep(store);
        await flush();
        expect(step.done).toBe(false);
        expect(store.getState().dealSend.resaveQueued).toBe(false);

        answer.resolve(OK_RESPONSE);
        await step.promise;
        await settled(store);
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('пишет то же, отправка уже в опросе — документ не ждёт, нового опроса нет', async () => {
        const write = deferred<DealWriteOutcome>();
        mocks.send.mockResolvedValue(QUEUED_RESPONSE);
        mocks.waitForDealWrite.mockReturnValue(write.promise);
        const store = makeStore();
        store.dispatch(saveDealInBackground());
        await vi.waitFor(() => expect(store.getState().dealSend.phase).toBe('write'));

        await store.dispatch(saveDealBeforeDocument());

        expect(store.getState().dealSend.resaveQueued).toBe(false);
        write.resolve({ kind: 'written' });
        await settled(store);
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(mocks.waitForDealWrite).toHaveBeenCalledTimes(1);
    });

    it('сменили только шаблон, пока отправка идёт, — повтора нет', async () => {
        const answer = deferred<DealSendResponseDto>();
        mocks.send.mockReturnValueOnce(answer.promise);
        const store = makeStore();
        store.dispatch(saveDealInBackground());
        store.dispatch({ type: EDIT.template });

        const step = runStep(store);
        await flush();
        expect(store.getState().dealSend.resaveQueued).toBe(false);

        answer.resolve(OK_RESPONSE);
        await step.promise;
        await settled(store);
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('строки с начала отправки менялись — повтор в очереди, документ ждёт ответа на него', async () => {
        const first = deferred<DealSendResponseDto>();
        mocks.send.mockReturnValueOnce(first.promise);
        const store = makeStore();
        store.dispatch(saveDealInBackground());
        store.dispatch({ type: EDIT.quantity });

        const step = runStep(store);
        await flush();
        expect(step.done).toBe(false);
        expect(store.getState().dealSend.resaveQueued).toBe(true);

        first.resolve(OK_RESPONSE);
        await step.promise;
        expect(mocks.send).toHaveBeenCalledTimes(2);
        await settled(store);
        expect(isDealWriteNeeded(store.getState())).toBe(false);
    });
});
