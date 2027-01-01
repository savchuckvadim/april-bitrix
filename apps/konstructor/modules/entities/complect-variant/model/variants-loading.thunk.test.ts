import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWith } from '../../document-payload/lib/__fixtures__/root-state';
import { oneGarantGeneral, withVariantsSmart } from '../../offer-document/lib/__fixtures__/variants-state';
import { recordOf } from '../../offer-document/lib/__fixtures__/variant-records';
import type { ComplectVariantItem } from '../lib/api/complect-variant-helper';
import { complectVariantReducer } from './ComplectVariantSlice';
import { COMPLECT_MODE, DEFAULT_COMPLECT_COMPOSITION, type ComplectComposition, type ComplectVariantRecordDto } from './dto';
import {
    ensureSaleKnown,
    fetchComplectVariants,
    reloadFailedVariants,
    waitComplectVariantsLoading,
} from './variants-loading.thunk';

/** Загрузка вариантов: повторы и предел у наших запросов, ожидание и повторная загрузка. */
const mocks = vi.hoisted(() => ({
    records: vi.fn<() => Promise<ComplectVariantRecordDto[]>>(),
    composition: vi.fn<() => Promise<ComplectComposition | null>>(),
    items: vi.fn<() => Promise<ComplectVariantItem[]>>(),
}));

vi.mock('../lib/api/complect-variant-helper', () => ({
    ComplectVariantHelper: class {
        listRecords = mocks.records;
        getComposition = mocks.composition;
        listItems = mocks.items;
    },
}));

const RECORDS = [recordOf(1, 11, 'ur'), recordOf(2, 12, 'buh')];
const ITEMS: ComplectVariantItem[] = [
    { id: 11, title: 'Юристу', stageId: 'DT1:NEW' },
    { id: 12, title: 'Бухгалтеру', stageId: 'DT1:NEW' },
];
const TOGETHER = { ...DEFAULT_COMPLECT_COMPOSITION, mode: COMPLECT_MODE.multi_contract };

const makeStore = () => {
    const state = withVariantsSmart(rootStateWith(oneGarantGeneral()));
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            complectVariant: complectVariantReducer(current.complectVariant, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};
const variantsOf = (store: ReturnType<typeof makeStore>) => store.getState().complectVariant;

/** Запрос, на который сервер не отвечает. */
const hung = () => new Promise<never>(() => undefined);
const refused = () => Promise.reject(new Error('нет связи'));
/** Дать закончиться всему, что не ждёт времени. */
const flush = () => vi.advanceTimersByTimeAsync(0);
/** Два повтора нашего запроса с паузами. */
const RETRIES_MS = 1_500;

beforeEach(() => {
    vi.useFakeTimers();
    mocks.records.mockReset().mockResolvedValue(RECORDS);
    mocks.composition.mockReset().mockResolvedValue(null);
    mocks.items.mockReset().mockResolvedValue(ITEMS);
});
afterEach(async () => {
    // загрузка живёт в модуле: тест не наследует чужую
    mocks.items.mockResolvedValue([]);
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
});

describe('наши запросы: слепки и настройки сделки', () => {
    it('быстрый отказ повторяется: список загружен', async () => {
        mocks.records.mockImplementationOnce(refused);
        const store = makeStore();
        const loading = store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);
        await loading;

        expect(mocks.records).toHaveBeenCalledTimes(2);
        expect(variantsOf(store)).toMatchObject({ status: 'ready', itemsStatus: 'ready', records: RECORDS });
    });

    it('список так и не пришёл: режим сделки всё равно известен', async () => {
        mocks.records.mockImplementation(refused);
        mocks.composition.mockResolvedValue(TOGETHER);
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);

        expect(mocks.records).toHaveBeenCalledTimes(3);
        expect(variantsOf(store)).toMatchObject({
            status: 'error',
            error: 'нет связи',
            records: [],
            composition: TOGETHER,
            isCompositionRead: true,
        });
    });

    it('настройки не пришли: режим неизвестен, и список без них не показывается', async () => {
        mocks.composition.mockImplementation(refused);
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);

        expect(variantsOf(store)).toMatchObject({ status: 'error', records: [], isCompositionRead: false });
    });

    it('сервер завис: через 20 секунд это отказ, медленный ответ до того принят', async () => {
        mocks.records.mockImplementation(hung);
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(19_000);
        expect(variantsOf(store).status).toBe('loading');
        await vi.advanceTimersByTimeAsync(1_000);
        expect(variantsOf(store)).toMatchObject({ status: 'error', error: 'сервер не ответил вовремя' });

        mocks.records.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve(RECORDS), 15_000)));
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(15_000);
        expect(variantsOf(store).status).toBe('ready');
        expect(mocks.records).toHaveBeenCalledTimes(2);
    });
});

describe('повторная загрузка', () => {
    it('«К сделке» после отказа загружает список заново, загруженный не трогает', async () => {
        mocks.items.mockRejectedValueOnce(new Error('Битрикс не отвечает'));
        const store = makeStore();
        await store.dispatch(fetchComplectVariants());
        expect(variantsOf(store)).toMatchObject({ status: 'error', records: [] });

        store.dispatch(reloadFailedVariants());
        expect(variantsOf(store).status).toBe('loading');
        await flush();
        expect(variantsOf(store)).toMatchObject({ status: 'ready', records: RECORDS, items: ITEMS });

        store.dispatch(reloadFailedVariants());
        expect(mocks.records).toHaveBeenCalledTimes(2);
    });

    it('опоздавший отказ прежней загрузки новую не перебивает', async () => {
        mocks.composition.mockImplementation(refused);
        mocks.items.mockImplementationOnce(
            () => new Promise((_resolve, reject) => setTimeout(() => reject(new Error('Битрикс не отвечает')), 30_000)),
        );
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);
        expect(variantsOf(store).status).toBe('error');

        mocks.composition.mockResolvedValue(TOGETHER);
        store.dispatch(reloadFailedVariants());
        await flush();
        expect(variantsOf(store).status).toBe('ready');
        await vi.advanceTimersByTimeAsync(30_000);
        expect(variantsOf(store)).toMatchObject({ status: 'ready', itemsStatus: 'ready', records: RECORDS });
    });

    it('опоздавший ответ прежней загрузки новую не перебивает', async () => {
        mocks.composition.mockImplementation(refused);
        const stale: ComplectVariantItem[] = [{ id: 11, title: 'Прежнее имя', stageId: 'DT1:NEW' }];
        mocks.items.mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(stale), 30_000)));
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);

        mocks.composition.mockResolvedValue(TOGETHER);
        store.dispatch(reloadFailedVariants());
        await vi.advanceTimersByTimeAsync(30_000);
        expect(variantsOf(store)).toMatchObject({ status: 'ready', items: ITEMS });
    });

    it('после загрузки ждать нечего', async () => {
        await makeStore().dispatch(fetchComplectVariants());
        await expect(waitComplectVariantsLoading()).resolves.toBeUndefined();
    });
});

describe('ждём, пока станет видно, что продаётся', () => {
    /** Ожидание и признак, что оно закончилось. */
    const waitSale = (store: ReturnType<typeof makeStore>) => {
        const state = { isDone: false };
        void store.dispatch(ensureSaleKnown()).then(() => {
            state.isDone = true;
        });
        return state;
    };

    it('обычная сделка: ни запросов, ни ожидания', async () => {
        const store = makeStore();
        await store.dispatch(ensureSaleKnown());
        expect(mocks.records).not.toHaveBeenCalled();

        mocks.items.mockRejectedValueOnce(new Error('Битрикс не отвечает'));
        await store.dispatch(fetchComplectVariants());
        await store.dispatch(ensureSaleKnown());
        // продаётся открытый вариант: отказавший список для этого не нужен
        expect(variantsOf(store).status).toBe('error');
        expect(mocks.records).toHaveBeenCalledTimes(1);
    });

    it('режим неизвестен: список грузится ещё раз, медленный Битрикс обычную сделку не держит', async () => {
        mocks.composition.mockImplementation(refused);
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        await vi.advanceTimersByTimeAsync(RETRIES_MS);

        mocks.composition.mockResolvedValue(null);
        mocks.items.mockImplementation(hung);
        const waiting = waitSale(store);
        await flush();

        expect(waiting.isDone).toBe(true);
        expect(variantsOf(store)).toMatchObject({ status: 'ready', itemsStatus: 'loading' });
    });

    it('варианты продаются вместе: дожидается стадий, но не дольше 20 секунд', async () => {
        mocks.composition.mockResolvedValue(TOGETHER);
        mocks.items.mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(ITEMS), 5_000)));
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        const waiting = waitSale(store);
        await vi.advanceTimersByTimeAsync(4_000);
        expect(waiting.isDone).toBe(false);
        await vi.advanceTimersByTimeAsync(1_000);
        expect(waiting.isDone).toBe(true);
        // ждали ту же загрузку, второй не было
        expect(mocks.records).toHaveBeenCalledTimes(1);

        mocks.items.mockImplementation(hung);
        store.dispatch(fetchComplectVariants());
        const stuck = waitSale(store);
        await vi.advanceTimersByTimeAsync(20_000);
        expect(stuck.isDone).toBe(true);
        expect(variantsOf(store).itemsStatus).toBe('loading');

        // запрос завис: следующее ожидание спрашивает Битрикс заново
        mocks.items.mockResolvedValue(ITEMS);
        const again = waitSale(store);
        await flush();
        expect(again.isDone).toBe(true);
        expect(variantsOf(store)).toMatchObject({ status: 'ready', itemsStatus: 'ready', items: ITEMS });
    });

    it('стадий не дождались, а ответ всё-таки пришёл: он на месте', async () => {
        mocks.composition.mockResolvedValue(TOGETHER);
        mocks.items.mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(ITEMS), 25_000)));
        const store = makeStore();
        store.dispatch(fetchComplectVariants());
        const waiting = waitSale(store);
        await vi.advanceTimersByTimeAsync(20_000);
        expect(waiting.isDone).toBe(true);

        await vi.advanceTimersByTimeAsync(5_000);
        expect(variantsOf(store)).toMatchObject({ itemsStatus: 'ready', items: ITEMS });
        expect(mocks.items).toHaveBeenCalledTimes(1);
    });
});
