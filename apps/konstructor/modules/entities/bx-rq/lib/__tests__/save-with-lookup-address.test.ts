import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const helper = vi.hoisted(() => ({
    storeRecord: vi.fn(),
    storeAddress: vi.fn(),
    storeBank: vi.fn(),
    declineCase: vi.fn(),
    fetch: vi.fn(),
}));

vi.mock('../api/rq-helper', () => ({ RqHelper: vi.fn(() => helper) }));

import { bxrqActions, bxrqReducer } from '../../model/BxRqSlice';
import { saveBaseWithLookupAddress } from '../../model/BxRqThunk';
import {
    BX_ADDRESS_TYPE,
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type RqItem,
    type RqRecord,
} from '../../model/types';

const field = (code: string): RqItem => ({
    type: 'string',
    name: code,
    value: '',
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

const template: RqRecord = {
    bx_id: -1,
    preset_id: 2,
    type: RQ_TYPE.ORGANIZATION,
    fields: [field('inn')],
    address: {
        items: [
            { anchor_id: 0, type_id: BX_ADDRESS_TYPE.REGISTERED, name_type: 'Юридический адрес', fields: [field('address_1')] },
        ],
        current: null,
    },
    bank: { items: [], current: null, fields: [] },
};

const makeStore = () => {
    const store = configureStore({ reducer: { bxrq: bxrqReducer } });
    store.dispatch(
        bxrqActions.setFetched({
            bxrq: {
                [RQ_TYPE.ORGANIZATION]: { items: [], default: template },
                [RQ_TYPE.IP]: { items: [], default: template },
                [RQ_TYPE.FIZ]: { items: [], default: template },
                current: null,
            },
        }),
    );
    store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.ORGANIZATION }));
    store.dispatch(bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION }));
    store.dispatch(bxrqActions.setBaseProp({ code: 'inn', value: '7707 083893' }));
    store.dispatch(
        bxrqActions.setLookupAddress({ value: { inn: '7707083893', values: { address_1: 'ул Вавилова, д 19' } } }),
    );
    return store;
};

const run = (store: ReturnType<typeof makeStore>) =>
    // thunk живёт на полном сторе приложения, здесь хватает среза bxrq
    (store.dispatch as unknown as (thunk: unknown) => Promise<void>)(
        saveBaseWithLookupAddress('portal.example', 5, RQ_TYPE.ORGANIZATION),
    );

describe('saveBaseWithLookupAddress', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        helper.storeRecord.mockResolvedValue(901);
        helper.storeAddress.mockResolvedValue(undefined);
    });

    it('сначала сохраняет реквизит, затем пишет найденный адрес тем же путём, что ручная правка', async () => {
        const store = makeStore();
        await run(store);

        expect(helper.storeRecord).toHaveBeenCalledTimes(1);
        expect(helper.storeAddress).toHaveBeenCalledTimes(1);
        const [, , rqId, address] = helper.storeAddress.mock.calls[0]!;
        expect(rqId).toBe(901);
        expect(address.type_id).toBe(BX_ADDRESS_TYPE.REGISTERED);
        expect(address.fields.find((item: RqItem) => item.code === 'address_1')?.value).toBe('ул Вавилова, д 19');
        const state = store.getState().bxrq;
        // окно адреса не открывалось: адрес ушёл на бэк напрямую
        expect(state.creating.address).toBeNull();
        expect(state.creating.lookupAddress).toBeNull();
        expect(state.current.item?.address.items[0]?.fields[0]?.value).toBe('ул Вавилова, д 19');
    });

    it('адрес не искали: адрес не пишется', async () => {
        const store = makeStore();
        store.dispatch(bxrqActions.setLookupAddress({ value: null }));
        await run(store);
        expect(helper.storeRecord).toHaveBeenCalledTimes(1);
        expect(helper.storeAddress).not.toHaveBeenCalled();
    });

    it('реквизит не сохранился: адрес ждёт в сторе, окно остаётся', async () => {
        helper.storeRecord.mockRejectedValue(new Error('Ошибка'));
        const store = makeStore();
        await run(store);
        expect(helper.storeAddress).not.toHaveBeenCalled();
        const state = store.getState().bxrq;
        expect(state.creating.base).not.toBeNull();
        expect(state.creating.lookupAddress?.values).toEqual({ address_1: 'ул Вавилова, д 19' });
    });

    it('адрес найден для другого ИНН: реквизит сохраняется, адрес не пишется', async () => {
        const store = makeStore();
        store.dispatch(bxrqActions.setBaseProp({ code: 'inn', value: '500100732259' }));
        await run(store);
        expect(helper.storeRecord).toHaveBeenCalledTimes(1);
        expect(helper.storeAddress).not.toHaveBeenCalled();
        expect(store.getState().bxrq.creating.address).toBeNull();
    });

    it('адрес не записался: реквизит сохранён, окно адреса открыто с найденным значением и текстом ошибки', async () => {
        helper.storeAddress.mockRejectedValue(new Error('Сбой'));
        const store = makeStore();
        await run(store);
        const state = store.getState().bxrq;
        expect(state.current.item?.bx_id).toBe(901);
        expect(state.creating.address?.fields[0]?.value).toBe('ул Вавилова, д 19');
        expect(state.errors?.save).toBe('Сбой');
    });
});
