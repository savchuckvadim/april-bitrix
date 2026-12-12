'use client';

import { useMemo } from 'react';
import { DataImportApi, type DataImportEmployee } from '@/modules/entities/data-import';
import { useDataImportRequest } from './use-data-import-request';

export interface DataImportPortalEmployees {
    /** Все активные сотрудники портала; не загружены — пусто. */
    items: readonly DataImportEmployee[];
    loading: boolean;
    error: string | null;
}

const NONE: readonly DataImportEmployee[] = [];

/** Сотрудники портала для выбора ответственных — один раз на портал. */
export const useDataImportEmployees = (domain: string | null): DataImportPortalEmployees => {
    const api = useMemo(() => new DataImportApi(), []);
    const request = useMemo(() => (domain ? () => api.employees(domain) : null), [api, domain]);
    const { data, loading, error } = useDataImportRequest(request, 'employees');
    return { items: data ?? NONE, loading, error };
};
