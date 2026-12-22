import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { appActions, type InitApp } from '@/modules/app/model/AppSlice';
import { bxrqActions, bxrqReducer } from '../../model/BxRqSlice';
import { openCurrentBaseEdit, takeInnEditRequest } from '../../model/BxRqThunk';
import {
    BANK_RQ_ITEM_CODE,
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type RqItem,
    type RqRecord,
} from '../../model/types';

const field = (code: string, value = ''): RqItem => ({
    type: 'string',
    name: code,
    value,
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

const record = (bxId: number): RqRecord => ({
    bx_id: bxId,
    preset_id: 2,
    type: RQ_TYPE.ORGANIZATION,
    fields: [field('inn', bxId > 0 ? '7707083893' : '')],
    address: { items: [], current: null },
    bank: {
        items: [{ id: 5, fields: [field(BANK_RQ_ITEM_CODE.BANK_COMMENTS, 'р/с 40702')] }],
        current: null,
        fields: [],
    },
});

const makeStore = (items: RqRecord[]) => {
    const store = configureStore({ reducer: { bxrq: bxrqReducer } });
    store.dispatch(
        bxrqActions.setFetched({
            bxrq: {
                [RQ_TYPE.ORGANIZATION]: { items, default: record(-1) },
                [RQ_TYPE.IP]: { items: [], default: record(-1) },
                [RQ_TYPE.FIZ]: { items: [], default: record(-1) },
                current: null,
            },
        }),
    );
    store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.ORGANIZATION }));
    return store;
};

// thunk живёт на полном сторе приложения, здесь хватает среза bxrq
const dispatchThunk = <T>(store: ReturnType<typeof makeStore>, thunk: unknown): T =>
    (store.dispatch as unknown as (action: unknown) => T)(thunk);

describe('запрос шапки «открыть правку ИНН»', () => {
    it('снимается ровно один раз: второй вызов его уже не видит', () => {
        const store = makeStore([]);
        expect(dispatchThunk<boolean>(store, takeInnEditRequest())).toBe(false);

        store.dispatch(bxrqActions.requestInnEdit());
        expect(dispatchThunk<boolean>(store, takeInnEditRequest())).toBe(true);
        expect(dispatchThunk<boolean>(store, takeInnEditRequest())).toBe(false);

        // повторное нажатие на том же экране ставит новый запрос
        store.dispatch(bxrqActions.requestInnEdit());
        expect(dispatchThunk<boolean>(store, takeInnEditRequest())).toBe(true);
    });

    it('сменилась сделка или компания: неисполненный запрос снимается сам', () => {
        const store = makeStore([]);
        store.dispatch(bxrqActions.requestInnEdit());
        store.dispatch(
            appActions.setAppData({
                domain: 'portal.example',
                dealId: 2,
                user: { ID: 1 },
                deal: { ID: 2 },
                company: { ID: 3, TITLE: 'Компания' },
            } as unknown as InitApp),
        );
        expect(store.getState().bxrq.innEditRequested).toBe(false);
        expect(dispatchThunk<boolean>(store, takeInnEditRequest())).toBe(false);
    });

    it('правка текущего: окно основных полей сохранённого реквизита с «прочими реквизитами» банка', () => {
        const store = makeStore([record(42)]);
        dispatchThunk(store, openCurrentBaseEdit(RQ_TYPE.ORGANIZATION));
        const { base, simpleBankComment, baseInBackground } = store.getState().bxrq.creating;
        expect(base?.bx_id).toBe(42);
        expect(simpleBankComment).toBe('р/с 40702');
        expect(baseInBackground).toBe(false);
    });
});

describe('черновик без окна', () => {
    it('сценарий собирает черновик в фоне; сбой сохранения показывает его в окне', () => {
        const store = makeStore([]);
        store.dispatch(bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION, inBackground: true }));
        expect(store.getState().bxrq.creating.baseInBackground).toBe(true);

        store.dispatch(bxrqActions.showBaseDraft());
        expect(store.getState().bxrq.creating.baseInBackground).toBe(false);
        expect(store.getState().bxrq.creating.base).not.toBeNull();
    });

    it('обычный «Новый реквизит» и отмена окно не прячут', () => {
        const store = makeStore([]);
        store.dispatch(bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION, inBackground: true }));
        store.dispatch(bxrqActions.cancelBaseCreating());
        expect(store.getState().bxrq.creating.baseInBackground).toBe(false);

        store.dispatch(bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION }));
        expect(store.getState().bxrq.creating.baseInBackground).toBe(false);
    });
});
