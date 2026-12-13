'use client';

import { useMemo } from 'react';
import { DataImportApi, type DataImportColumns } from '@/modules/entities/data-import';
import { useDataImportRequest } from './use-data-import-request';

export interface DataImportColumnsResult {
    columns: DataImportColumns | null;
    loading: boolean;
    error: string | null;
}

/**
 * Колонки файла и куда они запишутся: читаются при открытии загрузки
 * (поля портала могли поставить или сопоставить с прошлого раза). В
 * Битрикс бэк при этом не пишет.
 */
export const useDataImportColumns = (
    importId: string,
    domain: string | null,
): DataImportColumnsResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const request = useMemo(
        () => (domain ? () => api.columns(domain, importId) : null),
        [api, domain, importId],
    );
    const { data, loading, error } = useDataImportRequest(request, 'columns');
    return { columns: data, loading, error };
};
