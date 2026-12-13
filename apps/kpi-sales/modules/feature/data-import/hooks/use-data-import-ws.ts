'use client';

import { useEffect, useRef } from 'react';
import type { WSClient } from '@workspace/ws';
import { getWSClient } from '@/modules/app/model/ws-client';
import {
    DATA_IMPORT_WS_EVENT_NAMES,
    dataImportRoom,
    parseDataImportWsEvent,
    type DataImportWsEvent,
} from '@/modules/entities/data-import';

const ROOM_JOIN = 'room:join';
const ROOM_LEAVE = 'room:leave';

const wsClientOrNull = (): WSClient | null => {
    try {
        return getWSClient();
    } catch {
        // WS ещё не поднят (страница открыта до инициализации) — хватит опроса.
        return null;
    }
};

/**
 * Ход загрузок портала по WS: страница вступает в комнату портала
 * (`data-import:<домен>`) и разбирает события всех загрузок. Вызывать один
 * раз на страницу: выход из комнаты при размонтировании снимает подписку
 * целиком. После переподключения сокета комната занимается заново.
 */
export const useDataImportWs = (
    domain: string | null,
    onEvent: (event: DataImportWsEvent) => void,
): void => {
    const handlerRef = useRef(onEvent);
    useEffect(() => {
        handlerRef.current = onEvent;
    }, [onEvent]);

    useEffect(() => {
        if (!domain) return;
        const client = wsClientOrNull();
        if (!client) return;
        const { socket } = client;
        const room = dataImportRoom(domain);
        const join = () => {
            socket.emit(ROOM_JOIN, room);
        };
        if (socket.connected) join();
        socket.on('connect', join);

        const handlers = DATA_IMPORT_WS_EVENT_NAMES.map(name => {
            const handler = (payload: unknown) => {
                const event = parseDataImportWsEvent(name, payload);
                if (event) handlerRef.current(event);
            };
            socket.on(name, handler);
            return { name, handler };
        });

        return () => {
            socket.off('connect', join);
            handlers.forEach(({ name, handler }) => socket.off(name, handler));
            if (socket.connected) socket.emit(ROOM_LEAVE, room);
        };
    }, [domain]);
};
