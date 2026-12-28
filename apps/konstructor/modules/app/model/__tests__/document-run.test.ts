import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions, appReducer } from '../AppSlice';
import { openDealPage, runDocumentToDeal } from '../document-run.thunk';
import type { RootState } from '../store';

/** Документ во фрейме Битрикса: уход в сделку сразу или отдельным шагом. */
vi.mock('../../consts/app-global', async importOriginal => ({
    ...(await importOriginal<typeof import('../../consts/app-global')>()),
    IS_PROD: true,
}));
vi.mock('@/modules/entities/complect-variant', () => ({ ensureFirstVariant: () => async () => undefined }));
vi.mock('@/modules/features/deal-send/model/deal-send-thunk', () => ({ saveDealBeforeDocument: () => async () => undefined }));

const DEAL_URL = 'https://gsr.bitrix24.ru/crm/deal/details/7/';

const makeStore = (dealId: number | null = 7) =>
    configureStore({
        reducer: (
            current: RootState = {
                app: { ...appReducer(undefined, { type: '@@init' }), domain: 'gsr.bitrix24.ru', dealId },
            } as unknown as RootState,
            action: UnknownAction,
        ): RootState => ({ ...current, app: appReducer(current.app, action) }),
    });

describe('документ и уход в сделку', () => {
    const replace = vi.fn<(url: string) => void>();

    beforeEach(() => {
        replace.mockReset();
        vi.stubGlobal('window', { top: { location: { replace } } });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('готовый документ уводит в сделку, экран загрузки остаётся до ухода', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => true))).toBe(true);

        expect(replace).toHaveBeenCalledWith(DEAL_URL);
        expect(store.getState().app.busy).toBe('Открываю сделку…');
    });

    it('stay: документ готов, менеджер остаётся на экране для следующего шага', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => true, { stay: true }))).toBe(true);

        expect(replace).not.toHaveBeenCalled();
        expect(store.getState().app.busy).toBeNull();
    });

    it('документ не собрался: остаёмся на экране', async () => {
        const store = makeStore();

        expect(await store.dispatch(runDocumentToDeal('Формирую…', async () => false))).toBe(false);

        expect(replace).not.toHaveBeenCalled();
        expect(store.getState().app.busy).toBeNull();
    });

    it('openDealPage: следующий шаг сам уводит в сделку; без сделки идти некуда', () => {
        expect(makeStore().dispatch(openDealPage())).toBe(true);
        expect(replace).toHaveBeenCalledTimes(1);

        const withoutDeal = makeStore(null);
        expect(withoutDeal.dispatch(openDealPage())).toBe(false);
        expect(withoutDeal.getState().app.busy).toBeNull();
        expect(replace).toHaveBeenCalledTimes(1);
    });

    it('другой документ ещё формируется: второй не запускается', async () => {
        const store = makeStore();
        store.dispatch(appActions.setBusy('Формирую КП…'));
        const task = vi.fn(async () => true);

        expect(await store.dispatch(runDocumentToDeal('Формирую…', task))).toBe(false);
        expect(task).not.toHaveBeenCalled();
    });
});
