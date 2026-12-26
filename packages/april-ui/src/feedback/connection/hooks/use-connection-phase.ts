'use client';

import { useSyncExternalStore } from 'react';
import { connectionStore } from '../connection.store';
import type { ConnectionPhase } from '../connection.types';

/** Есть ли сейчас связь с нашими бэкендами. */
export const useConnectionPhase = (): ConnectionPhase =>
    useSyncExternalStore(
        connectionStore.subscribe,
        connectionStore.getSnapshot,
        connectionStore.getServerSnapshot,
    );
