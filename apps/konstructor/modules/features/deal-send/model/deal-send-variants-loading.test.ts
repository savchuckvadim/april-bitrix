import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { fetchComplectVariants } from '@/modules/entities/complect-variant';
import type { ComplectVariantItem } from '@/modules/entities/complect-variant/lib/api/complect-variant-helper';
import {
    complectVariantActions,
    complectVariantReducer,
} from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import {
    COMPLECT_MODE,
    DEFAULT_COMPLECT_COMPOSITION,
    type ComplectComposition,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant/model/dto';
import {
    OPEN_VARIANT_ID,
    contractUnitsState,
    twoVariantRecords,
    unitItems,
} from '@/modules/entities/contract-document/lib/__fixtures__/contract-units-state';
import {
    withVariantsRefused,
    withVariantsRequested,
    withVariantsSmart,
} from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { DEAL_VARIANTS_FAILED_BLOCKER } from '@/modules/entities/offer-document/lib/select-deal-product-rows';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { DEAL_VARIANTS_LATE_BLOCKER } from '../lib/late-variants-blocker.util';
import { dealSendReducer } from './DealSendSlice';
import { dealSendProgress } from './deal-send-progress';
import { sendDeal } from './deal-send-thunk';

/**
 * «Сохранить сделку», пока неизвестно, какие варианты продаются: отправка сама
 * загружает список и только потом решает, какие товары в неё идут.
 */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
    records: vi.fn<() => Promise<ComplectVariantRecordDto[]>>(),
    composition: vi.fn<() => Promise<ComplectComposition | null>>(),
    items: vi.fn<() => Promise<ComplectVariantItem[]>>(),
}));

vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = mocks.send;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));
vi.mock('@/modules/entities/complect-variant/lib/api/complect-variant-helper', () => ({
    ComplectVariantHelper: class {
        listRecords = mocks.records;
        getComposition = mocks.composition;
        listItems = mocks.items;
    },
}));
vi.mock('@/modules/shared/lib/with-attempts.util', () => ({ withAttempts: <T>(run: () => Promise<T>) => run() }));

const TOGETHER: ComplectComposition = { ...DEFAULT_COMPLECT_COMPOSITION, mode: COMPLECT_MODE.multi_contract };

/** Сборка на экране: один комплект «Бухгалтер», смарт вариантов на портале есть. */
const sale = () => withVariantsSmart(contractUnitsState(COMPLECT_MODE.multi_contract, twoVariantRecords()));
const LIVE_ROWS = sale().rowSet.general.rows.length;

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            complectVariant: complectVariantReducer(current.complectVariant, action),
            dealSend: dealSendReducer(current.dealSend, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
/** Список уже загружался, вариант открыт, а перечитать его не удалось. */
const afterFailure = (): RootState => {
    const state = sale();
    return {
        ...state,
        complectVariant: complectVariantReducer(state.complectVariant, complectVariantActions.failed('нет связи')),
    };
};
const sentRows = () => mocks.send.mock.lastCall?.[0].productRows?.length;

beforeEach(() => {
    vi.resetAllMocks();
    mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [] });
    mocks.saveSnapshot.mockImplementation(() => async () => true);
    mocks.records.mockResolvedValue(twoVariantRecords());
    mocks.composition.mockResolvedValue(TOGETHER);
    mocks.items.mockResolvedValue(unitItems);
});
afterEach(() => {
    dealSendProgress.reset();
});

describe('сохранение сделки, когда список вариантов не загрузился', () => {
    it('проданы все варианты: список загружен ещё раз, в сделку ушли товары каждого', async () => {
        const store = makeStore(afterFailure());

        expect(await store.dispatch(sendDeal())).toBe(true);
        expect(store.getState().complectVariant).toMatchObject({ status: 'ready', openVariantSmartId: OPEN_VARIANT_ID });
        expect(sentRows()).toBe(LIVE_ROWS + 1);
    });

    it('режим был неизвестен, а сделка обычная: сохранена, Битрикс с его стадиями не ждали', async () => {
        mocks.composition.mockResolvedValue(null);
        mocks.items.mockReturnValue(new Promise(() => undefined));
        const store = makeStore(withVariantsRefused(sale()));

        expect(await store.dispatch(sendDeal())).toBe(true);
        expect(store.getState().complectVariant.itemsStatus).toBe('loading');
        expect(sentRows()).toBe(LIVE_ROWS);
    });

    it('снова отказ: в сделку ничего не ушло, причина на экране', async () => {
        mocks.composition.mockRejectedValue(new Error('нет связи'));
        const store = makeStore(withVariantsRefused(sale()));

        expect(await store.dispatch(sendDeal())).toBe(false);
        expect(mocks.records).toHaveBeenCalledTimes(1);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(store.getState().dealSend).toMatchObject({ status: 'error', error: DEAL_VARIANTS_FAILED_BLOCKER });
    });

    it('варианты нашлись, а менеджер их ещё не видел: выбирает он, сделка не тронута', async () => {
        const store = makeStore(withVariantsRefused(sale()));

        expect(await store.dispatch(sendDeal())).toBe(false);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(store.getState().dealSend).toMatchObject({ status: 'error', error: DEAL_VARIANTS_LATE_BLOCKER });
    });
});

describe('сохранение сделки, пока варианты загружаются', () => {
    it('ждёт ту же загрузку: на экране «идёт отправка», второе нажатие запроса не добавляет', async () => {
        let answer: (settings: ComplectComposition | null) => void = () => undefined;
        mocks.composition.mockReturnValue(
            new Promise(resolve => {
                answer = resolve;
            }),
        );
        const store = makeStore(withVariantsRequested(sale()));
        store.dispatch(fetchComplectVariants());

        const sending = store.dispatch(sendDeal());
        expect(store.getState().dealSend.status).toBe('sending');
        expect(await store.dispatch(sendDeal())).toBe(false);
        expect(mocks.send).not.toHaveBeenCalled();

        answer(null);
        expect(await sending).toBe(true);
        expect(mocks.records).toHaveBeenCalledTimes(1);
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(sentRows()).toBe(LIVE_ROWS);
    });

    it('обычная сделка: списка не ждёт и заново его не грузит', async () => {
        const known = contractUnitsState(COMPLECT_MODE.compare, twoVariantRecords());
        const complectVariant = complectVariantReducer(known.complectVariant, complectVariantActions.loading());
        const store = makeStore(withVariantsSmart({ ...known, complectVariant }));

        expect(await store.dispatch(sendDeal())).toBe(true);
        expect(mocks.records).not.toHaveBeenCalled();
        expect(sentRows()).toBe(LIVE_ROWS);
    });
});
