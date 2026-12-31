import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import {
    complectVariantActions,
    complectVariantReducer,
} from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import {
    COMPLECT_MODE,
    DEFAULT_COMPLECT_COMPOSITION,
    type ComplectMode,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant/model/dto';
import { recordOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { serviceOfferActions, serviceOfferReducer } from '@/modules/entities/service-offer';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import type { DealWriteStatus } from '../lib/deal-write-status.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { ensureNextPeriodSaved, saveDealInBackground, sendDeal } from './deal-send-thunk';
import { dealSendProgress } from './deal-send-progress';

/**
 * «Сохранить сделку» при вариантах комплекта: строки всех участников, когда
 * варианты продаются вместе, и блокировка записи, если участника собрать нельзя.
 * Сеть и слепок сделки подменены: проверяется запрос бэку и итог в сторе.
 */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<() => Promise<DealWriteStatus>>(),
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
const OTHER_ID = 202;

const stateOf = (mode: ComplectMode, records: ComplectVariantRecordDto[]): RootState => {
    const base = rootStateWithVariants(records, [
        { id: OPEN_ID, title: 'Бухгалтеру', stageId: 'DT1:NEW' },
        { id: OTHER_ID, title: 'Юристу', stageId: 'DT1:NEW' },
    ]);
    let complectVariant = complectVariantReducer(
        base.complectVariant,
        complectVariantActions.setComposition({ ...DEFAULT_COMPLECT_COMPOSITION, mode }),
    );
    complectVariant = complectVariantReducer(complectVariant, complectVariantActions.setOpenVariant(OPEN_ID));
    return { ...base, complectVariant };
};

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            dealSend: dealSendReducer(current.dealSend, action),
            serviceOffer: serviceOfferReducer(current.serviceOffer, action),
        }),
    });

// ход отправок живёт в модуле: тест не наследует номера и ожидания соседа
afterEach(() => {
    dealSendProgress.reset();
});

describe('сохранение сделки при вариантах комплекта', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [] });
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    it('«Все варианты, каждому свой договор»: в запросе строки живого набора и слепка, sort сквозной', async () => {
        const state = stateOf(COMPLECT_MODE.multi_contract, [recordOf(1, OPEN_ID, 'ur'), recordOf(2, OTHER_ID, 'ur')]);
        const store = makeStore(state);

        const saved = await store.dispatch(sendDeal());

        const rows = mocks.send.mock.lastCall?.[0].productRows ?? [];
        expect(saved).toBe(true);
        expect(rows).toHaveLength(state.rowSet.general.rows.length + 1);
        expect(rows.map(row => row.sort)).toEqual(rows.map((_, index) => index));
        expect(store.getState().dealSend.status).toBe('done');
    });

    it('режим «Только открытый вариант»: в запросе только строки живого набора', async () => {
        const state = stateOf(COMPLECT_MODE.compare, [recordOf(1, OPEN_ID, 'ur'), recordOf(2, OTHER_ID, 'ur')]);
        const store = makeStore(state);

        await store.dispatch(sendDeal());

        const rows = mocks.send.mock.lastCall?.[0].productRows ?? [];
        expect(rows).toHaveLength(state.rowSet.general.rows.length);
    });

    it('участника собрать нельзя: запрос не уходит, текст блокера в ошибке отправки', async () => {
        const state = stateOf(COMPLECT_MODE.multi_contract, [
            recordOf(1, OPEN_ID, 'ur'),
            recordOf(2, OTHER_ID, 'ur', '{broken'),
        ]);
        const store = makeStore(state);

        const saved = await store.dispatch(sendDeal());

        const { status, error } = store.getState().dealSend;
        expect(saved).toBe(false);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        expect(status).toBe('error');
        expect(error).toContain('Вариант «Юристу» нельзя включить в документ: слепок не читается');
    });

    it('режим «Только открытый вариант»: нечитаемый слепок запись не блокирует', async () => {
        const state = stateOf(COMPLECT_MODE.compare, [
            recordOf(1, OPEN_ID, 'ur'),
            recordOf(2, OTHER_ID, 'ur', '{broken'),
        ]);
        const store = makeStore(state);

        const saved = await store.dispatch(sendDeal());

        expect(saved).toBe(true);
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });
});

/** Ответ бэка, который завершается по команде теста: отправка «висит», пока её не отпустят. */
const deferredResponse = () => {
    let resolve!: (response: DealSendResponseDto) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<DealSendResponseDto>((done, fail) => {
        resolve = done;
        reject = fail;
    });
    return { promise, resolve, reject };
};

const OK_RESPONSE: DealSendResponseDto = { dealId: 129487, created: false, skipped: [] };

describe('сохранение сделки в фоне: «Далее: Документ» не ждёт результата', () => {
    // запись открытого варианта («Юрист») отстаёт от сборки («Бухгалтер»): очередной отправке есть что сохранять
    const newStore = () => makeStore(stateOf(COMPLECT_MODE.compare, [recordOf(1, OPEN_ID, 'ur')]));
    const settled = (store: ReturnType<typeof newStore>) =>
        vi.waitFor(() => expect(store.getState().dealSend.status).not.toBe('sending'));

    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.send.mockResolvedValue(OK_RESPONSE);
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    it('успех: отправка ушла, объявления о сбое нет', async () => {
        const store = newStore();
        store.dispatch(saveDealInBackground());
        // вызывающий не ждёт: отправка уже идёт
        expect(store.getState().dealSend.status).toBe('sending');
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', failure: null, resaveQueued: false });
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сбой: причина остаётся объявлением, исключения наружу не летит', async () => {
        mocks.send.mockRejectedValue(new Error('Network Error'));
        const store = newStore();
        store.dispatch(saveDealInBackground());
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'error', failure: 'Network Error' });
    });

    it('«Пересохранить» после сбоя: объявление висит до результата и уходит по успеху', async () => {
        mocks.send.mockRejectedValueOnce(new Error('Network Error'));
        const store = newStore();
        store.dispatch(saveDealInBackground());
        await settled(store);

        const retry = deferredResponse();
        mocks.send.mockReturnValueOnce(retry.promise);
        store.dispatch(saveDealInBackground());
        // повтор идёт, объявление ещё на месте
        expect(store.getState().dealSend).toMatchObject({ status: 'sending', failure: 'Network Error' });
        retry.resolve(OK_RESPONSE);
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', failure: null });
    });

    it('закрытое объявление не возвращается без нового сбоя', async () => {
        mocks.send.mockRejectedValueOnce(new Error('Network Error'));
        const store = newStore();
        store.dispatch(saveDealInBackground());
        await settled(store);
        store.dispatch(dealSendActions.failureDismissed());
        expect(store.getState().dealSend.failure).toBeNull();

        mocks.send.mockRejectedValueOnce(new Error('Снова сбой'));
        store.dispatch(saveDealInBackground());
        await settled(store);
        expect(store.getState().dealSend.failure).toBe('Снова сбой');
    });

    it('нажатия подряд: вторая отправка встаёт в очередь, параллельных запросов нет', async () => {
        const first = deferredResponse();
        mocks.send.mockReturnValueOnce(first.promise);
        const store = newStore();

        store.dispatch(saveDealInBackground());
        store.dispatch(saveDealInBackground());
        store.dispatch(saveDealInBackground());
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(store.getState().dealSend.resaveQueued).toBe(true);

        first.resolve(OK_RESPONSE);
        await vi.waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(2));
        await settled(store);
        // три нажатия схлопнулись в одну повторную отправку по свежему состоянию
        expect(mocks.send).toHaveBeenCalledTimes(2);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', resaveQueued: false });
    });

    it('первая отправка упала, повторная по очереди удалась: объявление уходит', async () => {
        const first = deferredResponse();
        mocks.send.mockReturnValueOnce(first.promise);
        const store = newStore();

        store.dispatch(saveDealInBackground());
        store.dispatch(saveDealInBackground());
        first.reject(new Error('Network Error'));
        await vi.waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(2));
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'done', failure: null, resaveQueued: false });
    });

    it('первая отправка удалась, повторная по очереди упала: объявление появляется', async () => {
        const first = deferredResponse();
        mocks.send.mockReturnValueOnce(first.promise).mockRejectedValueOnce(new Error('Сбой повторной'));
        const store = newStore();

        store.dispatch(saveDealInBackground());
        store.dispatch(saveDealInBackground());
        first.resolve(OK_RESPONSE);
        await vi.waitFor(() => expect(store.getState().dealSend.failure).toBe('Сбой повторной'));
        await settled(store);
        expect(store.getState().dealSend).toMatchObject({ status: 'error', resaveQueued: false });
    });

    it('кнопка «Сохранить сделку» во время фоновой отправки второй запрос не запускает', async () => {
        const first = deferredResponse();
        mocks.send.mockReturnValueOnce(first.promise);
        const store = newStore();

        store.dispatch(saveDealInBackground());
        expect(await store.dispatch(sendDeal())).toBe(false);
        expect(mocks.send).toHaveBeenCalledTimes(1);
        first.resolve(OK_RESPONSE);
        await settled(store);
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сбой проверки до отправки (нет главной строки) тоже становится объявлением', async () => {
        const empty = stateOf(COMPLECT_MODE.compare, []);
        const store = makeStore({ ...empty, rowSet: { ...empty.rowSet, general: { ...empty.rowSet.general, rows: [] } } });
        store.dispatch(saveDealInBackground());
        await settled(store);
        expect(store.getState().dealSend.failure).toBe('Нечего отправлять: нет главной строки');
        expect(mocks.send).not.toHaveBeenCalled();
    });
});

describe('сделка отдела сервиса: пока шла запись, открыли другой период', () => {
    const serviceStore = () => {
        const state = stateOf(COMPLECT_MODE.compare, [recordOf(1, OPEN_ID, 'ur')]);
        return makeStore({ ...state, app: { ...state.app, department: APP_DEP.SERVICE } });
    };
    const openNextPeriod = serviceOfferActions.periodOpened({
        mode: 'smart',
        hasSnapshot: true,
        smartId: 77,
        fields: [],
        values: {},
    });

    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.send.mockResolvedValue(OK_RESPONSE);
    });

    it('слепок прежнего периода не записался: объявление называет его, «Пересохранить» не предлагается', async () => {
        const store = serviceStore();
        mocks.saveSnapshot.mockImplementation(() => async () => {
            store.dispatch(openNextPeriod);
            return false;
        });

        expect(await store.dispatch(sendDeal())).toBe(false);

        const { status, error, failure, isFailureFinal } = store.getState().dealSend;
        expect({ status, error, isFailureFinal }).toEqual({ status: 'idle', error: null, isFailureFinal: true });
        expect(failure).toBe(
            'Текущий период сохранён не до конца. Сделка записана, предложение не сохранилось: ошибка сохранения. ' +
                'Вернитесь в него и сохраните ещё раз',
        );
    });

    it('итог и замечания прежнего периода к открытому не относятся', () => {
        const store = serviceStore();
        store.dispatch(dealSendActions.failed('нет связи'));
        store.dispatch(openNextPeriod);

        expect(store.getState().dealSend).toMatchObject({ status: 'idle', error: null, warnings: [], failure: null });
    });

    it('прежний период ещё подтверждается, а новому нужен элемент смарта: своя отправка идёт следом', async () => {
        vi.useFakeTimers();
        const store = serviceStore();
        mocks.send.mockImplementation(async request =>
            request.target ? { ...OK_RESPONSE, smartId: 77 } : { ...OK_RESPONSE, operationId: 'op-1' },
        );
        mocks.status.mockResolvedValue({ state: 'completed', done: true, ok: true, error: null });
        mocks.saveSnapshot.mockImplementation(() => async () => true);
        const sending = store.dispatch(sendDeal());
        await vi.advanceTimersByTimeAsync(0);
        expect(store.getState().dealSend.phase).toBe('write');
        store.dispatch(
            serviceOfferActions.periodOpened({ mode: 'smart', hasSnapshot: false, smartId: null, fields: [], values: {} }),
        );

        const saved = store.dispatch(ensureNextPeriodSaved());
        expect(mocks.send).toHaveBeenCalledTimes(1);
        await vi.runAllTimersAsync();

        expect(await saved).toBeNull();
        expect(await sending).toBe(true);
        expect(store.getState().serviceOffer.smartId).toBe(77);
        expect(mocks.send.mock.calls.map(([request]) => Boolean(request.target))).toEqual([false, true]);
        vi.useRealTimers();
    });

    it('период прежний: обычный сбой с «Пересохранить»', async () => {
        const store = serviceStore();
        mocks.saveSnapshot.mockImplementation(() => async () => false);

        await store.dispatch(sendDeal());

        expect(store.getState().dealSend).toMatchObject({
            status: 'error',
            isFailureFinal: false,
            failure: 'Сделка записана, предложение не сохранилось: ошибка сохранения',
        });
    });
});
