'use client';

import { createContext, useContext } from 'react';
import type { DigestDrillTarget } from './digest-drill.util';

/**
 * Открытие экрана «что за числом» из глубины виджетов (ячейка таблицы).
 * Состояние живёт в DigestBody (use-digest-drill-state), ячейкам нужен
 * только вызов «открыть». Вне поставщика — ничего не делает.
 */
export interface DigestDrillControls {
    openDrill: (target: DigestDrillTarget) => void;
}

const DigestDrillContext = createContext<DigestDrillControls>({
    openDrill: () => undefined,
});

export const DigestDrillProvider = DigestDrillContext.Provider;

export const useDigestDrillControls = (): DigestDrillControls =>
    useContext(DigestDrillContext);
