'use client';

import { useMemo } from 'react';
import {
    DataImportApi,
    uploadForImport,
    type DataImportPreview,
    type DataImportUpload,
} from '@/modules/entities/data-import';
import { useDataImportRequest } from './use-data-import-request';

export interface DataImportPreviewResult {
    preview: DataImportPreview | null;
    loading: boolean;
    error: string | null;
}

/**
 * Предпросмотр открытой загрузки: файл загружен в этом окне — его разбор
 * сразу; открыта из списка или по адресу — сохранённый разбор с бэка.
 */
export const useDataImportPreview = (
    importId: string,
    domain: string | null,
    upload: DataImportUpload | null,
): DataImportPreviewResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const local = uploadForImport(importId, upload);
    const hasLocal = local !== null;
    const request = useMemo(
        () => (!hasLocal && domain ? () => api.savedPreview(domain, importId) : null),
        [api, domain, importId, hasLocal],
    );
    const saved = useDataImportRequest(request, 'preview');

    if (local) return { preview: local, loading: false, error: null };
    return { preview: saved.data, loading: saved.loading, error: saved.error };
};
