'use client';

import { useMemo } from 'react';
import {
    DataImportApi,
    needsWritePreflight,
    type DataImportStatus,
} from '@/modules/entities/data-import';
import { useDataImportRequest } from './use-data-import-request';

export interface DataImportPreflightResult {
    /** Замечания проверки до запуска записи; не загружены — пусто. */
    warnings: readonly string[];
    loading: boolean;
    error: string | null;
}

const NONE: readonly string[] = [];

/**
 * Проверка перед записью: какие колонки пропустятся, нет полей или шаблонов
 * реквизитов. Подгружается, когда запись можно запустить (проверка дублей
 * готова); в Битрикс бэк при этом не пишет.
 */
export const useDataImportPreflight = (
    importId: string,
    domain: string | null,
    status: DataImportStatus | null,
): DataImportPreflightResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const enabled = needsWritePreflight(status);
    const request = useMemo(
        () => (enabled && domain ? () => api.preflight(domain, importId) : null),
        [api, domain, importId, enabled],
    );
    const { data, loading, error } = useDataImportRequest(request, 'preflight');
    return { warnings: data ?? NONE, loading, error };
};
