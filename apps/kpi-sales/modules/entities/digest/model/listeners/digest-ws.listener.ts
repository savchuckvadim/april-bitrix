import { isAnyOf, ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { WSClient } from '@workspace/ws';
import { appActions } from '@/modules/app/model/AppSlice';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import { getWSClient } from '@/modules/app/model/ws-client';
import {
    DIGEST_WS_EVENTS,
    handleDigestDone,
    handleDigestError,
    handleDigestPartial,
    type DigestWsErrorPayload,
    type DigestWsReportPayload,
} from './digest-ws.handlers';

export { DIGEST_WS_EVENTS } from './digest-ws.handlers';

const waitForConnection = async (wsClient: WSClient) =>
    new Promise<void>(resolve => {
        if (wsClient.socket.connected) resolve();
        else wsClient.socket.once('connect', () => resolve());
    });

/** Повторный setAppData (реинициализация домена) не должен плодить хендлеры. */
let handlersWired = false;

/**
 * Дайджест из очереди: partial — показать готовое и ждать дальше, done —
 * итог (с данными — сразу, без данных — повторный POST), error — ошибка.
 * Матчинг по requestKey внутри редьюсеров; поллинг остаётся
 * самодостаточным фолбэком (см. digest-ws.handlers).
 */
export const startDigestWsListener = (
    listener: ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >,
) => {
    listener.startListening({
        matcher: isAnyOf(appActions.setAppData),
        effect: async (_action, { dispatch }) => {
            if (handlersWired) return;
            const wsClient = getWSClient();
            await waitForConnection(wsClient);
            handlersWired = true;

            wsClient.on(DIGEST_WS_EVENTS.DONE, (payload?: DigestWsReportPayload) =>
                handleDigestDone(dispatch, payload),
            );
            wsClient.on(DIGEST_WS_EVENTS.PARTIAL, (payload?: DigestWsReportPayload) =>
                handleDigestPartial(dispatch, payload),
            );
            wsClient.on(DIGEST_WS_EVENTS.ERROR, (payload?: DigestWsErrorPayload) =>
                handleDigestError(dispatch, payload),
            );
        },
    });
};
