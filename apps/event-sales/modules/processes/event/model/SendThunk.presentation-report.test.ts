import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';

import type {
    AppDispatch,
    AppGetState,
    RootState,
} from '@/modules/app/model/store';
import {
    mountDefaultKvWindow,
    mountKvWindow,
    TEST_DOMAIN,
} from '@/modules/processes/event-outbox/lib/outbox-test-kit';
import { resetOutboxPersistRequestForTests } from '@/modules/processes/event-outbox/model/OutboxThunk';
import {
    afterPresentationActions,
    afterPresentationReducer,
    type AfterPresentationState,
} from '@/modules/features/AfterPresentation/model/AfterPresentationSlice';
import { flowStatusActions } from './FlowStatusSlice';
import { sendEvent } from './SendThunk';

/**
 * Пометка «отчёт о презентации отправлен» на настоящем редьюсере, пока
 * идёт доставка: финиш (и «К списку событий») появляется сразу после
 * записи конверта, а доставка при лежащей сети длится секунды. Пометка
 * ставится до финиша и снимается, только если отчёт не ушёл, — форма
 * события, открытого за это время, не задевается.
 */

const { sendFlowMock } = vi.hoisted(() => ({ sendFlowMock: vi.fn() }));

vi.mock('@workspace/api', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/api')>()),
    clearFromLocalStorage: () => Promise.resolve(),
}));

vi.mock('../lib/api/flow-helper', () => ({
    FlowHelper: class {
        sendFlow = (dto: unknown) => sendFlowMock(dto);
        getFlowStatus = vi.fn();
    },
}));

vi.mock('./FlowWatchThunk', () => ({
    watchFlowOperation: () => async () => undefined,
}));

vi.mock('../lib/build-flow-payload', () => ({
    buildFlowPayload: (_state: unknown, options: { operationId: string }) => ({
        domain: TEST_DOMAIN,
        operationId: options.operationId,
        plan: { isPlanned: false },
    }),
}));

vi.mock('@/modules/features/TaskLeadLinks/model/TaskLeadLinksThunk', () => ({
    ensureTaskLeadLinks: () => async () => undefined,
}));

const KEY_A = '42:5::';
const KEY_B = '77:9::';

const BAD_REQUEST = Object.assign(new Error('Bad Request'), {
    isAxiosError: true,
    response: { status: 422 },
});
const NETWORK_ERROR = Object.assign(new Error('Network Error'), {
    isAxiosError: true,
});

/** Стор: слайс отчёта настоящий, остальное — то, что читает sendEvent. */
const makeStore = (options: { throwOn?: string } = {}) => {
    let report: AfterPresentationState = afterPresentationReducer(undefined, {
        type: 'test/init',
    });
    const base = {
        app: {
            domain: TEST_DOMAIN,
            bitrix: {
                user: { ID: '7' },
                company: null,
                deal: null,
                lead: null,
            },
        },
        department: { mode: { current: null } },
        flowStatus: { operationId: null },
        eventTask: { current: { id: 42 } },
        eventItemMenu: { isActive: false },
    };
    const getState = (() =>
        ({
            ...base,
            afterPresentation: report,
        }) as unknown as RootState) as AppGetState;
    const dispatch = ((action: unknown) => {
        if (typeof action === 'function') {
            return (action as (d: AppDispatch, g: AppGetState) => unknown)(
                dispatch,
                getState,
            );
        }
        const typed = action as UnknownAction;
        if (typed.type === options.throwOn) {
            throw new Error('сбой посреди отправки');
        }
        if (typed.type.startsWith('afterPresentation/')) {
            report = afterPresentationReducer(report, typed);
        }
        return action;
    }) as AppDispatch;

    /** Открыть событие и ответить на пункт отчёта (ответы подтверждены). */
    const fill = (key: string, value: string) => {
        dispatch(afterPresentationActions.bindToEvent({ key }));
        dispatch(
            afterPresentationActions.setAnswer({
                id: 'op_xvost_offered',
                value,
            }),
        );
        dispatch(afterPresentationActions.setConfirmed({ status: true }));
    };
    const open = (key: string) =>
        dispatch(afterPresentationActions.bindToEvent({ key }));

    return { dispatch, fill, open, report: () => report };
};

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDefaultKvWindow();
    resetOutboxPersistRequestForTests();
    sendFlowMock.mockReset();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    mountKvWindow(null);
});

describe('пока доставка A идёт, менеджер уже в другой форме', () => {
    it('ушёл к списку и открыл B — после доставки A ответы B целы', async () => {
        const store = makeStore();
        store.fill(KEY_A, 'Проф');
        sendFlowMock.mockImplementation(
            async (dto: { operationId: string }) => {
                // Финиш уже на экране: «К списку событий» → клиент B.
                store.fill(KEY_B, 'Базовый');
                return { operationId: dto.operationId, status: 'queued' };
            },
        );

        await store.dispatch(sendEvent());
        // B заполнен, менеджер вышел к списку и вернулся в B.
        store.open(KEY_B);

        expect(store.report().checkPresentation.answers).toEqual({
            op_xvost_offered: 'Базовый',
        });
        expect(store.report().sentOperationId).toBeNull();
    });

    it('«новое событие» того же клиента во время доставки A — форма чистая', async () => {
        const store = makeStore();
        store.fill(KEY_A, 'Проф');
        const seen: { opened?: AfterPresentationState } = {};
        sendFlowMock.mockImplementation(
            async (dto: { operationId: string }) => {
                store.open(KEY_A);
                seen.opened = store.report();
                return { operationId: dto.operationId, status: 'queued' };
            },
        );

        await store.dispatch(sendEvent());

        expect(seen.opened?.checkPresentation.answers).toEqual({});
        // Подтверждение A не наследуется: отчёт нового события запишется.
        expect(seen.opened?.isConfirmed).toBe(false);
    });
});

describe('отчёт не ушёл — пометка снята, ответы снова за делом', () => {
    const expectAnswersBack = (store: ReturnType<typeof makeStore>) => {
        expect(store.report().sentOperationId).toBeNull();
        store.open(KEY_A);
        expect(store.report().checkPresentation.answers).toEqual({
            op_xvost_offered: 'Проф',
        });
    };

    it('отказ бэка (4xx)', async () => {
        const store = makeStore();
        store.fill(KEY_A, 'Проф');
        sendFlowMock.mockRejectedValue(BAD_REQUEST);

        await store.dispatch(sendEvent());

        expectAnswersBack(store);
    });

    it('конверт не записан, сеть легла', async () => {
        mountKvWindow({}); // kind none: запись конверта уходит в никуда
        vi.useFakeTimers();
        const store = makeStore();
        store.fill(KEY_A, 'Проф');
        sendFlowMock.mockRejectedValue(NETWORK_ERROR);

        const run = store.dispatch(sendEvent());
        await vi.advanceTimersByTimeAsync(2_000);
        await vi.advanceTimersByTimeAsync(5_000);
        await run;

        expectAnswersBack(store);
    });

    it('сбой посреди отправки (исключение после записи конверта)', async () => {
        const store = makeStore({ throwOn: flowStatusActions.setSending.type });
        store.fill(KEY_A, 'Проф');

        await store.dispatch(sendEvent());

        expectAnswersBack(store);
    });
});
