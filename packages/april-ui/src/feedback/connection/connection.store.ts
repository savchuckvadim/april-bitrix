import { CONNECTION_RESTORED_MS } from './connection.const';
import type { ConnectionPhase } from './connection.types';

/**
 * Состояние связи с нашими бэкендами — одно на вкладку (external store +
 * useSyncExternalStore). Приложение может ходить на несколько бэкендов,
 * поэтому хранилище помнит, какие из них сейчас лежат: `restoring` держится,
 * пока не поднимется последний.
 *
 * На сервере всегда `online`: источники там не отслеживаются.
 */

type Listener = () => void;

let phase: ConnectionPhase = 'online';
let restoredTimer: ReturnType<typeof setTimeout> | null = null;
const downSources = new Set<string>();
const listeners = new Set<Listener>();

const setPhase = (next: ConnectionPhase): void => {
    if (phase === next) return;
    phase = next;
    listeners.forEach(listener => listener());
};

const clearRestoredTimer = (): void => {
    if (restoredTimer !== null) clearTimeout(restoredTimer);
    restoredTimer = null;
};

export const connectionStore = {
    getSnapshot(): ConnectionPhase {
        return phase;
    },
    getServerSnapshot(): ConnectionPhase {
        return 'online';
    },
    subscribe(listener: Listener): () => void {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },
    markDown(sourceId: string): void {
        downSources.add(sourceId);
        clearRestoredTimer();
        setPhase('restoring');
    },
    markUp(sourceId: string): void {
        if (!downSources.delete(sourceId) || downSources.size > 0) return;
        setPhase('restored');
        restoredTimer = setTimeout(() => {
            restoredTimer = null;
            setPhase('online');
        }, CONNECTION_RESTORED_MS);
    },
    /** Только для тестов: вернуть исходное состояние. */
    reset(): void {
        downSources.clear();
        clearRestoredTimer();
        setPhase('online');
    },
};
