'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    applyWsEventToState,
    DATA_IMPORT_DUPLICATES_PAGE_SIZE,
    DATA_IMPORT_POLL_MS,
    DataImportApi,
    dataImportErrorText,
    isDataImportBusy,
    isFinalDataImportWsEvent,
    type DataImportActor,
    type DataImportState,
    type DataImportWriteForm,
    type DataImportWsEvent,
} from '@/modules/entities/data-import';
import {
    DATA_IMPORT_COMMAND_ERROR,
    runDataImportCommand,
    type DataImportCommand,
} from '../lib/data-import-commands';

/** Что сейчас выполняется над открытой загрузкой. */
export type DataImportSessionPending = DataImportCommand | 'write';

export interface DataImportSessionResult {
    state: DataImportState | null;
    loading: boolean;
    loadError: string | null;
    actionError: string | null;
    pending: DataImportSessionPending | null;
    /** Замечания preflight из ответа запуска записи: какие колонки пропустятся. */
    preflight: string[];
    /** Страница списка совпадений, с 1. */
    page: number;
    setPage: (page: number) => void;
    refresh: () => void;
    applyEvent: (event: DataImportWsEvent) => void;
    run: (command: DataImportCommand) => Promise<boolean>;
    startWrite: (form: DataImportWriteForm) => Promise<boolean>;
}

/**
 * Открытая загрузка: состояние с бэка (страница совпадений — в запросе),
 * ход по WS, запасной опрос, пока проверка, запись или откат идут, и команды.
 * Ответ команды — свежее состояние, его кладём сразу.
 */
export const useDataImportSession = (
    importId: string | null,
    actor: DataImportActor | null,
): DataImportSessionResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const domain = actor?.domain ?? null;
    const [state, setState] = useState<DataImportState | null>(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [pending, setPending] = useState<DataImportSessionPending | null>(null);
    const [preflight, setPreflight] = useState<string[]>([]);
    const seq = useRef(0);

    // Другая загрузка — всё с нуля.
    useEffect(() => {
        seq.current += 1;
        setState(null);
        setPage(1);
        setLoadError(null);
        setActionError(null);
        setPreflight([]);
    }, [importId]);

    const load = useCallback(async () => {
        if (!domain || !importId) return;
        const current = ++seq.current;
        setLoading(true);
        try {
            const next = await api.status(domain, importId, page, DATA_IMPORT_DUPLICATES_PAGE_SIZE);
            if (current !== seq.current) return;
            setState(next);
            setLoadError(null);
        } catch (e) {
            if (current === seq.current) setLoadError(dataImportErrorText(e, 'load'));
        } finally {
            if (current === seq.current) setLoading(false);
        }
    }, [api, domain, importId, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const busy = state !== null && isDataImportBusy(state.session.status);
    useEffect(() => {
        if (!busy) return;
        const timer = setInterval(() => void load(), DATA_IMPORT_POLL_MS);
        return () => clearInterval(timer);
    }, [busy, load]);

    const applyEvent = useCallback(
        (event: DataImportWsEvent) => {
            if (event.importId !== importId) return;
            setState(prev => (prev ? applyWsEventToState(prev, event) : prev));
            if (isFinalDataImportWsEvent(event)) void load();
        },
        [importId, load],
    );

    const perform = useCallback(
        async (
            kind: DataImportSessionPending,
            call: () => Promise<DataImportState>,
            onError: (e: unknown) => string,
        ): Promise<boolean> => {
            setPending(kind);
            setActionError(null);
            try {
                const next = await call();
                seq.current += 1;
                setState(next);
                // Ответ команды несёт список совпадений со страницей бэка по
                // умолчанию — перечитываем со своей страницей.
                void load();
                return true;
            } catch (e) {
                setActionError(onError(e));
                void load();
                return false;
            } finally {
                setPending(null);
            }
        },
        [load],
    );

    const run = useCallback(
        (command: DataImportCommand): Promise<boolean> => {
            if (!actor || !importId) return Promise.resolve(false);
            return perform(
                command,
                () => runDataImportCommand(api, actor, command, importId),
                e => dataImportErrorText(e, DATA_IMPORT_COMMAND_ERROR[command]),
            ).then(ok => {
                // Новая проверка дублей — список совпадений с первой страницы.
                if (ok && command.startsWith('duplicates')) setPage(1);
                return ok;
            });
        },
        [actor, api, importId, perform],
    );

    const startWrite = useCallback(
        (form: DataImportWriteForm): Promise<boolean> => {
            if (!actor || !importId) return Promise.resolve(false);
            return perform(
                'write',
                async () => {
                    const started = await api.startWrite(actor, importId, form);
                    setPreflight(started.warnings);
                    return started.status;
                },
                e => dataImportErrorText(e, 'write'),
            );
        },
        [actor, api, importId, perform],
    );

    const refresh = useCallback(() => void load(), [load]);

    return {
        state,
        loading,
        loadError,
        actionError,
        pending,
        preflight,
        page,
        setPage,
        refresh,
        applyEvent,
        run,
        startWrite,
    };
};
