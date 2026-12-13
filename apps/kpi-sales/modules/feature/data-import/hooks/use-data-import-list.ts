'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    applyWsEventToList,
    DATA_IMPORT_LIST_POLL_MS,
    DataImportApi,
    dataImportErrorText,
    isDataImportBusy,
    isFinalDataImportWsEvent,
    type DataImportActor,
    type DataImportListItem,
    type DataImportWsEvent,
} from '@/modules/entities/data-import';
import {
    DATA_IMPORT_COMMAND_ERROR,
    runDataImportCommand,
    type DataImportCommand,
} from '../lib/data-import-commands';

/** Команда над строкой списка, которая сейчас выполняется. */
export interface DataImportListPending {
    importId: string;
    command: DataImportCommand;
}

export interface DataImportListResult {
    items: DataImportListItem[];
    loading: boolean;
    error: string | null;
    /** Ошибка последней команды над строкой — текстом, с номером строки. */
    commandError: { importId: string; text: string } | null;
    pending: DataImportListPending | null;
    refresh: () => void;
    applyEvent: (event: DataImportWsEvent) => void;
    run: (command: DataImportCommand, importId: string) => Promise<boolean>;
}

/**
 * Загрузки портала: список с бэка, ход по WS, запасной опрос, пока есть
 * идущие. Команды над строкой (остановить, откатить) — сразу с перечитыванием.
 */
export const useDataImportList = (actor: DataImportActor | null): DataImportListResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const domain = actor?.domain ?? null;
    const [items, setItems] = useState<DataImportListItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [commandError, setCommandError] = useState<DataImportListResult['commandError']>(null);
    const [pending, setPending] = useState<DataImportListPending | null>(null);
    const seq = useRef(0);

    const load = useCallback(async () => {
        if (!domain) return;
        const current = ++seq.current;
        setLoading(true);
        try {
            const next = await api.list(domain);
            if (current !== seq.current) return;
            setItems(next);
            setError(null);
        } catch (e) {
            if (current === seq.current) setError(dataImportErrorText(e, 'load'));
        } finally {
            if (current === seq.current) setLoading(false);
        }
    }, [api, domain]);

    useEffect(() => {
        void load();
    }, [load]);

    const busy = items.some(item => isDataImportBusy(item.status));
    useEffect(() => {
        if (!busy) return;
        const timer = setInterval(() => void load(), DATA_IMPORT_LIST_POLL_MS);
        return () => clearInterval(timer);
    }, [busy, load]);

    // Последний список для разбора событий: событие чужой загрузки, которой
    // в списке нет, — повод перечитать список, а не менять строки.
    const itemsRef = useRef(items);
    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    // Ход загрузки, которой нет в списке, идёт событием на каждую пачку —
    // перечитываем список не чаще раза в интервал опроса.
    const missingReloadAt = useRef(0);

    const applyEvent = useCallback(
        (event: DataImportWsEvent) => {
            const next = applyWsEventToList(itemsRef.current, event);
            if (next) {
                itemsRef.current = next;
                setItems(next);
            }
            if (isFinalDataImportWsEvent(event)) {
                void load();
                return;
            }
            const now = Date.now();
            if (!next && now - missingReloadAt.current > DATA_IMPORT_LIST_POLL_MS) {
                missingReloadAt.current = now;
                void load();
            }
        },
        [load],
    );

    const refresh = useCallback(() => void load(), [load]);

    const run = useCallback(
        async (command: DataImportCommand, importId: string): Promise<boolean> => {
            if (!actor) return false;
            setPending({ importId, command });
            setCommandError(null);
            try {
                await runDataImportCommand(api, actor, command, importId);
                return true;
            } catch (e) {
                setCommandError({
                    importId,
                    text: dataImportErrorText(e, DATA_IMPORT_COMMAND_ERROR[command]),
                });
                return false;
            } finally {
                setPending(null);
                void load();
            }
        },
        [actor, api, load],
    );

    return {
        items,
        loading,
        error,
        commandError,
        pending,
        refresh,
        applyEvent,
        run,
    };
};
