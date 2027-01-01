import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import {
    complectVariantActions,
    complectVariantReducer,
} from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { COMPLECT_MODE } from '@/modules/entities/complect-variant/model/dto';
import { recordOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { dealSendReducer } from './DealSendSlice';
import { dealSendProgress } from './deal-send-progress';
import { saveDealIfChanged, sendDeal } from './deal-send-thunk';

/** Открыт отклонённый вариант: в товары сделки он не идёт, а его правки не пропадают. */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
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

const VARIANT = 201;
const itemsAt = (stage: string) => [{ id: VARIANT, title: 'Бухгалтеру', stageId: `DT1:${stage}` }];

const makeStore = () => {
    const state = rootStateWithVariants([recordOf(1, VARIANT, 'ur')], itemsAt('REJECTED'), undefined, {
        mode: COMPLECT_MODE.compare,
        openVariantSmartId: VARIANT,
    });
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            complectVariant: complectVariantReducer(current.complectVariant, action),
            dealSend: dealSendReducer(current.dealSend, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};

beforeEach(() => {
    vi.resetAllMocks();
    mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [] });
    mocks.saveSnapshot.mockImplementation(() => async () => true);
});
afterEach(() => dealSendProgress.reset());

describe('сделка при отклонённом варианте на экране', () => {
    it('«Сохранить сделку»: товары не ушли, причина названа', async () => {
        const store = makeStore();

        expect(await store.dispatch(sendDeal())).toBe(false);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(store.getState().dealSend.error).toContain('Вариант «Бухгалтеру» отклонён');
    });

    it('переход к документам: сделка не тронута и без ошибки, правки записаны в слепок', () => {
        const store = makeStore();
        store.dispatch(saveDealIfChanged());

        expect(mocks.send).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(store.getState().dealSend.status).toBe('idle');
    });

    it('вариант вернули в работу: следующий переход пишет сделку', async () => {
        const store = makeStore();
        store.dispatch(complectVariantActions.itemsLoaded(itemsAt('DRAFT')));
        store.dispatch(saveDealIfChanged());

        await vi.waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(1));
    });
});
