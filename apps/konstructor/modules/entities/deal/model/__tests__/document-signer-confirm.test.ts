import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXCompany, IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '../../lib/service/employee-read.service';
import { confirmDocumentSigner } from '../DocumentSignerThunk';

/**
 * Запасной ход заметный: ответственного прочитать не удалось — перед
 * формированием окно «Документ будет подписан вами — <имя>». «Подписать мной»
 * отдаёт текущего пользователя, «Повторить» читает ответственного заново.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная' } as IBXUser;
const DEAL = { ID: 700, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const COMPANY = { ID: '9' } as unknown as IBXCompany;
const NO_RETRY_PAUSE = { delayMs: 0 };

/** Стор с app и слушателями: окно ждёт ответа через addListener. */
const makeStore = (deal: IBXDeal | null) => {
    const listenerMiddleware = createListenerMiddleware();
    const initial = { app: appReducer(undefined, { type: '@@init' }) } as RootState;
    const store = configureStore({
        reducer: (current: RootState = initial, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    store.dispatch(appActions.setAppData({ domain: 'gsr.bitrix24.ru', user, deal, company: COMPANY, dealId: 700 }));
    return store;
};

/** Ждём, пока формирование откроет окно подписи. */
const untilConfirmOpened = async (store: ReturnType<typeof makeStore>) => {
    for (let step = 0; step < 20 && !store.getState().app.signerConfirm; step += 1) {
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    return store.getState().app.signerConfirm;
};

describe('окно подписи при запасном ходе', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    it('ответственный прочитан — окна нет', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        const store = makeStore(DEAL);
        expect(await store.dispatch(confirmDocumentSigner(NO_RETRY_PAUSE))).toEqual(assignee);
        expect(store.getState().app.signerConfirm).toBeNull();
    });

    it('сделка не прочиталась — окно с именем текущего пользователя; «Подписать мной» — подписывает он', async () => {
        const store = makeStore(null);
        const pending = store.dispatch(confirmDocumentSigner(NO_RETRY_PAUSE));

        expect(await untilConfirmOpened(store)).toEqual({ signerName: 'Пётр Открывший' });
        store.dispatch(appActions.signerConfirmAnswered('self'));

        expect(await pending).toEqual(user);
        expect(store.getState().app.signerConfirm).toBeNull();
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('сбой чтения — окно; «Повторить» читает заново и подписывает ответственный', async () => {
        mocks.getByIds
            .mockRejectedValueOnce(new Error('network'))
            .mockRejectedValueOnce(new Error('network'))
            .mockRejectedValueOnce(new Error('network'))
            .mockRejectedValueOnce(new Error('network'))
            .mockResolvedValueOnce([assignee]);
        const store = makeStore(DEAL);
        const pending = store.dispatch(confirmDocumentSigner(NO_RETRY_PAUSE));

        expect(await untilConfirmOpened(store)).toEqual({ signerName: 'Пётр Открывший' });
        store.dispatch(appActions.signerConfirmAnswered('retry'));

        expect(await pending).toEqual(assignee);
        expect(store.getState().app.signerConfirm).toBeNull();
        expect(store.getState().app.bitrix.assigneeStatus).toBe('ready');
    });

    it('сотрудник не найден — «Повторить» читает поверх запомненного пустого ответа', async () => {
        mocks.getByIds.mockResolvedValueOnce([]).mockResolvedValueOnce([assignee]);
        const store = makeStore(DEAL);
        const pending = store.dispatch(confirmDocumentSigner(NO_RETRY_PAUSE));

        await untilConfirmOpened(store);
        store.dispatch(appActions.signerConfirmAnswered('retry'));

        expect(await pending).toEqual(assignee);
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });
});
