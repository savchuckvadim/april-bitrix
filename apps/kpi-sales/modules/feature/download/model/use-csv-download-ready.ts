'use client';

import {
    isCsvDownloadReady,
    type DownloadSourceName,
} from '../lib/download-availability.util';
import { useDownloadSources } from './use-download-sources';

/**
 * Активна ли кнопка CSV блока отчёта: источники блока загружены и
 * окончательные — то же правило, что у Excel (isCsvDownloadReady).
 */
export const useCsvDownloadReady = (
    ...names: DownloadSourceName[]
): boolean => isCsvDownloadReady(names, useDownloadSources());
