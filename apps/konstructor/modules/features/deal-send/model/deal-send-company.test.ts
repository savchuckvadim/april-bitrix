import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IBXDeal } from '@bitrix/index';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { parseSnapshotV2, snapshotActions } from '@/modules/entities/snapshot';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import type { DealAppearanceStatus } from '../lib/deal-appearance.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { DEAL_CREATE_NO_ANSWER_TEXT } from './create-new-deal';
import type { DealCreateAccepted, DealCreateRequest } from './deal-create.types';
import { isSentBuildCurrent, sendDeal } from './deal-send-thunk';
import { dealSendProgress } from './deal-send-progress';

type CreationStatus = DealSendStatusResponseDto & DealAppearanceStatus;

/**
 * «Создать сделку» из компании без сделки: фоновое создание со сборкой и ключом
 * попытки, ожидание номера и записи по operationId, чтение созданной сделки из
 * Битрикса. Сеть, слепок и Bitrix подменены: проверяются запросы бэку и итог в
 * сторе.
 */
const mocks = vi.hoisted(() => ({
    createInBackground: vi.fn<(request: DealCreateRequest) => Promise<DealCreateAccepted>>(),
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(operationId: string) => Promise<CreationStatus>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
    readDeal: vi.fn<(dealId: number) => Promise<IBXDeal | null>>(),
}));

// прежний запрос (бэк без фоновой ручки) перед созданием ищет открытую сделку компании: её нет
vi.mock('@/modules/app/lib/initialize/app-init/company-entry.util', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/app/lib/initialize/app-init/company-entry.util')>()),
    findOpenCompanyDeal: async () => ({ kind: 'none' as const }),
}));
vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        createInBackground = mocks.createInBackground;
        send = mocks.send;
        status = mocks.status;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));
vi.mock('@/modules/entities/deal', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/deal')>()),
    readDeal: mocks.readDeal,
}));
// опрос без пауз: тесты проверяют обращение thunk к ручке статуса
vi.mock('../lib/deal-appearance.util', async importOriginal => {
    const actual = await importOriginal<typeof import('../lib/deal-appearance.util')>();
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
vi.mock('../lib/deal-write-status.util', async importOriginal => {
    const actual = await importOriginal<typeof import('../lib/deal-write-status.util')>();
    return {
        ...actual,
        waitForDealWrite: (
            operationId: string,
            fetchStatus: Parameters<typeof actual.waitForDealWrite>[1],
        ) =>
            actual.waitForDealWrite(operationId, fetchStatus, {
                intervalMs: 0,
                maxAttempts: 3,
                wait: () => Promise.resolve(),
            }),
    };
});

const NEW_DEAL_ID = 700;
const NEW_DEAL = { ID: NEW_DEAL_ID, TITLE: 'ООО Ромашка', COMPANY_ID: '9' } as unknown as IBXDeal;

/** Компания без сделки: в приложении есть пользователь и компания, dealId нет */
const companyState = (): RootState => {
    const base = rootStateWithVariants([], []);
    return {
        ...base,
        app: {
            ...base.app,
            dealId: null,
            bitrix: {
                user: { ID: 5 } as unknown as RootState['app']['bitrix']['user'],
                deal: null,
                company: { ID: '9', TITLE: 'ООО Ромашка' } as unknown as RootState['app']['bitrix']['company'],
                assignedUser: null,
                assigneeStatus: 'none',
            },
        },
    };
};

/** Битрикс сделку ещё не создал */
const creating = (patch: Partial<CreationStatus> = {}): CreationStatus =>
    writeStatus({ dealId: null, state: 'active', done: false, ok: false, ...patch });

/** Ответ бэка с ошибкой, как его отдаёт axios */
const backendError = (status: number, message?: string) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data: message ? { message } : {} },
    });

/** Стор с настоящими срезами app и dealSend; `log` собирает типы действий по порядку */
const makeStore = (state: RootState, log: string[] = []) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            dealSend: dealSendReducer(current.dealSend, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).concat(
                () => next => action => {
                    if (typeof action === 'object' && action && 'type' in action) {
                        log.push(String(action.type));
                    }
                    return next(action);
                },
            ),
    });

const accepted = (patch: Partial<DealCreateAccepted> = {}): DealCreateAccepted => ({
    operationId: 'op-1',
    skipped: [],
    warnings: [],
    ...patch,
});

const sent = (patch: Partial<DealSendResponseDto> = {}): DealSendResponseDto => ({
    dealId: NEW_DEAL_ID,
    created: false,
    skipped: [],
    operationId: 'op-1',
    warnings: [],
    ...patch,
});

/** Задание создания: по умолчанию сделка есть, поля записаны */
const writeStatus = (patch: Partial<CreationStatus>): CreationStatus => ({
    operationId: 'op-1',
    dealId: NEW_DEAL_ID,
    state: 'completed',
    done: true,
    ok: true,
    attemptsMade: 1,
    error: null,
    result: null,
    ...patch,
});

// ход отправок живёт в модуле: тест не наследует номера и ожидания соседа
afterEach(() => {
    dealSendProgress.reset();
});

describe('«Создать сделку» из компании без сделки', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.createInBackground.mockResolvedValue(accepted());
        mocks.status.mockResolvedValue(writeStatus({}));
        mocks.saveSnapshot.mockImplementation(() => async () => true);
        mocks.readDeal.mockResolvedValue(NEW_DEAL);
    });

    it('сделку создаёт очередь бэка: в запросе компания, ответственный и ключ попытки, адреса сделки нет', async () => {
        const store = makeStore(companyState());

        await store.dispatch(sendDeal());

        const request = mocks.createInBackground.mock.lastCall?.[0];
        expect(request).not.toHaveProperty('dealId');
        expect(request?.companyId).toBe(9);
        expect(request?.userId).toBe(5);
        expect(request?.dealName).toBe('ООО Ромашка');
        expect(request?.requestKey).toMatch(/^[0-9a-f-]{36}$/);
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('вместе с запросом уходит сборка: бэк сохранит её, даже если вкладку закрыли', async () => {
        const state = companyState();
        const store = makeStore(state);

        await store.dispatch(sendDeal());

        const snapshot = mocks.createInBackground.mock.lastCall?.[0].snapshot;
        const build = parseSnapshotV2(snapshot?.rows);
        expect(snapshot?.userId).toBe(5);
        expect(build?.dealId).toBeNull();
        expect(build?.general.rows).toHaveLength(state.rowSet.general.rows.length);
    });

    it('Битрикс отвечает медленно: менеджер видит это до появления сделки, потом подсказка уходит', async () => {
        const actions: string[] = [];
        const store = makeStore(companyState(), actions);
        mocks.status
            .mockResolvedValueOnce(creating())
            .mockResolvedValueOnce(creating({ state: 'retrying', error: 'Битрикс не ответил' }))
            .mockResolvedValue(writeStatus({}));

        const ok = await store.dispatch(sendDeal());

        expect(ok).toBe(true);
        expect(actions.indexOf(dealSendActions.creationSlowed.type)).toBeGreaterThan(-1);
        expect(actions.indexOf(dealSendActions.creationSlowed.type)).toBeLessThan(
            actions.indexOf(appActions.setDealId.type),
        );
        expect(store.getState().dealSend.isCreationSlow).toBe(false);
    });

    it('Битрикс отказал: сделки нет, на кнопке причина, слепок не пишется', async () => {
        mocks.status.mockResolvedValue(
            creating({ state: 'failed', done: true, error: 'Битрикс не создал сделку: нет прав' }),
        );
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(false);
        expect(app.dealId).toBeNull();
        expect(dealSend.error).toBe('Битрикс не создал сделку: нет прав');
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });

    it('номера так и нет: исход неизвестен, ключ остаётся для повтора', async () => {
        mocks.status.mockResolvedValue(creating());
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(false);
        expect(app.dealId).toBeNull();
        expect(dealSend.error).toBe(DEAL_CREATE_NO_ANSWER_TEXT);
        expect(dealSend.requestKey).toBe(mocks.createInBackground.mock.lastCall?.[0].requestKey);
    });

    it('бэк ещё без фоновой ручки: сделку создаёт прежний запрос с тем же ключом', async () => {
        mocks.createInBackground.mockRejectedValue(backendError(404));
        mocks.send.mockResolvedValue(sent({ created: true }));
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const request = mocks.send.mock.lastCall?.[0];
        expect(ok).toBe(true);
        expect(request?.dealId).toBeNull();
        expect(request?.requestKey).toBe(mocks.createInBackground.mock.lastCall?.[0].requestKey);
        expect(store.getState().app.dealId).toBe(NEW_DEAL_ID);
    });

    it('бэк отказал с причиной: она на кнопке, прежний запрос не уходит', async () => {
        mocks.createInBackground.mockRejectedValue(backendError(422, 'На портале нет воронки продаж'));
        const store = makeStore(companyState());

        await store.dispatch(sendDeal());

        expect(store.getState().dealSend.error).toBe('На портале нет воронки продаж');
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('слепок пишется уже с новым dealId; созданная сделка читается и кладётся в приложение', async () => {
        const store = makeStore(companyState());
        let dealIdAtSnapshot: number | null = null;
        mocks.saveSnapshot.mockImplementation(() => async (_dispatch, getState) => {
            dealIdAtSnapshot = getState().app.dealId;
            return true;
        });

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(true);
        expect(dealIdAtSnapshot).toBe(NEW_DEAL_ID);
        expect(mocks.readDeal).toHaveBeenCalledWith(NEW_DEAL_ID);
        expect(app.dealId).toBe(NEW_DEAL_ID);
        expect(app.bitrix.deal).toEqual(NEW_DEAL);
        expect(dealSend.status).toBe('done');
        expect(dealSend.lastCreated).toBe(true);
    });

    it('сборку, пока ждали, не правили — в сделку ушло то, что на экране, кнопка ведёт к документам', async () => {
        const store = makeStore(companyState());

        await store.dispatch(sendDeal());

        expect(store.dispatch(isSentBuildCurrent())).toBe(true);
    });

    it('сделку уже сохранили из другой вкладки: свою сборку поверх не кладём, предупреждаем', async () => {
        mocks.status.mockResolvedValue(writeStatus({ result: { fields: 0, rows: null, superseded: true } }));
        const actions: string[] = [];
        const store = makeStore(companyState(), actions);

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(true);
        expect(app.dealId).toBe(NEW_DEAL_ID);
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        // слепок никто не запросит: без отметки вход и счёт ждали бы его
        expect(actions).toContain(snapshotActions.adopted.type);
        expect(dealSend.saved).toBeNull();
        expect(dealSend.warnings.map(warning => warning.problem)).toEqual([
            expect.stringContaining('более позднее сохранение'),
        ]);
    });

    it('setDeal уходит в стор: приложение получает сделку тем же действием, что запускает перезапуск инициализации', async () => {
        const actions: string[] = [];
        const store = makeStore(companyState(), actions);

        await store.dispatch(sendDeal());

        expect(actions).toContain(appActions.setDeal.type);
        expect(actions.indexOf(appActions.setDealId.type)).toBeLessThan(
            actions.indexOf(appActions.setDeal.type),
        );
    });

    it('номер сделки известен до записи полей; итог записи ждётся по тому же operationId', async () => {
        const writing = writeStatus({ state: 'active', done: false, ok: false });
        mocks.status
            .mockResolvedValueOnce(writing)
            .mockResolvedValueOnce(writing)
            .mockResolvedValueOnce(writeStatus({}));
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        expect(ok).toBe(true);
        expect(mocks.status).toHaveBeenCalledTimes(3);
        expect(mocks.status).toHaveBeenCalledWith('op-1');
        expect(store.getState().dealSend.status).toBe('done');
    });

    it('запись упала: сделка всё равно в приложении, ошибка с причиной на кнопке', async () => {
        mocks.status.mockResolvedValue(
            writeStatus({ state: 'failed', done: true, ok: false, error: 'Bitrix 500' }),
        );
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(false);
        expect(app.dealId).toBe(NEW_DEAL_ID);
        expect(app.bitrix.deal).toEqual(NEW_DEAL);
        expect(dealSend.status).toBe('error');
        expect(dealSend.error).toContain('Сделка 700 создана');
        expect(dealSend.error).toContain('Bitrix 500');
    });

    it('запись не завершилась за отведённое время: готово с предупреждением', async () => {
        mocks.status.mockResolvedValue(writeStatus({ state: 'active', done: false, ok: false }));
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const { dealSend } = store.getState();
        expect(ok).toBe(true);
        expect(dealSend.status).toBe('done');
        expect(dealSend.warnings.map(warning => warning.field)).toContain('Запись в сделку');
    });

    it('сделка не прочиталась из Битрикса: dealId остаётся, ошибки нет', async () => {
        mocks.readDeal.mockResolvedValue(null);
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        const { app, dealSend } = store.getState();
        expect(ok).toBe(true);
        expect(app.dealId).toBe(NEW_DEAL_ID);
        expect(app.bitrix.deal).toBeNull();
        expect(dealSend.status).toBe('done');
    });

    it('слепок не сохранился: сделка в приложении, на кнопке ошибка слепка', async () => {
        mocks.saveSnapshot.mockImplementation(() => async () => false);
        const store = makeStore(companyState());

        const ok = await store.dispatch(sendDeal());

        expect(ok).toBe(false);
        expect(store.getState().app.bitrix.deal).toEqual(NEW_DEAL);
        expect(store.getState().dealSend.error).toContain('предложение не сохранилось');
    });
});

describe('ключ попытки создать сделку', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.status.mockResolvedValue(writeStatus({}));
        mocks.saveSnapshot.mockImplementation(() => async () => true);
        mocks.readDeal.mockResolvedValue(NEW_DEAL);
    });

    it('повтор после сбоя берёт тот же ключ, новая попытка после успеха ключа не имеет', async () => {
        mocks.createInBackground
            .mockRejectedValueOnce(new Error('сеть оборвалась'))
            .mockResolvedValue(accepted());
        mocks.send.mockResolvedValue(sent());
        const store = makeStore(companyState());

        const first = await store.dispatch(sendDeal());
        const keyAfterFailure = store.getState().dealSend.requestKey;
        const second = await store.dispatch(sendDeal());
        const third = await store.dispatch(sendDeal());

        const [firstRequest, secondRequest] = mocks.createInBackground.mock.calls.map(([request]) => request);
        const thirdRequest = mocks.send.mock.lastCall?.[0];
        expect(first).toBe(false);
        expect(second).toBe(true);
        expect(third).toBe(true);
        expect(keyAfterFailure).toBeTruthy();
        expect(firstRequest?.requestKey).toBe(keyAfterFailure);
        expect(secondRequest?.requestKey).toBe(keyAfterFailure);
        // сделка создана: дальше обычное сохранение, ключа у него нет
        expect(mocks.createInBackground).toHaveBeenCalledTimes(2);
        expect(thirdRequest?.dealId).toBe(NEW_DEAL_ID);
        expect(thirdRequest?.requestKey).toBeUndefined();
        expect(store.getState().dealSend.requestKey).toBeNull();
    });

    it('после успешного создания ключ сброшен, а ошибка записи его не возвращает', async () => {
        mocks.createInBackground.mockResolvedValue(accepted());
        mocks.status.mockResolvedValue(
            writeStatus({ state: 'failed', done: true, ok: false, error: 'Bitrix 500' }),
        );
        const store = makeStore(companyState());

        await store.dispatch(sendDeal());

        expect(store.getState().dealSend.requestKey).toBeNull();
    });
});

describe('сохранение существующей сделки', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    it('запись не поставлена в очередь: на кнопке ошибка', async () => {
        mocks.send.mockResolvedValue(sent({ operationId: null, warnings: ['write_not_queued'] }));
        const store = makeStore(rootStateWithVariants([], []));

        const ok = await store.dispatch(sendDeal());

        expect(ok).toBe(false);
        expect(mocks.status).not.toHaveBeenCalled();
        expect(store.getState().dealSend.error).toContain('не записались');
    });

    it('ключа и чтения сделки нет: bitrix.deal остаётся тем, что загрузил старт', async () => {
        mocks.send.mockResolvedValue(sent({ dealId: 129487, operationId: null }));
        const base = rootStateWithVariants([], []);
        const store = makeStore(base);

        const ok = await store.dispatch(sendDeal());

        expect(ok).toBe(true);
        expect(mocks.send.mock.lastCall?.[0].requestKey).toBeUndefined();
        expect(mocks.createInBackground).not.toHaveBeenCalled();
        expect(mocks.readDeal).not.toHaveBeenCalled();
    });
});
