'use client';

import { useCallback, useMemo, useState } from 'react';
import {
    DATA_IMPORT_TEXT,
    DataImportApi,
    dataImportErrorText,
} from '@/modules/entities/data-import';
import { saveBlobAsFile } from '../lib/save-blob';

export interface DataImportTemplateResult {
    downloading: boolean;
    error: string | null;
    download: () => Promise<void>;
}

/** «Скачать шаблон»: файл .xlsx с бэка сохраняется под русским именем. */
export const useDataImportTemplate = (): DataImportTemplateResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const [downloading, setDownloading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const download = useCallback(async () => {
        setDownloading(true);
        setError(null);
        try {
            const blob = await api.downloadTemplate();
            saveBlobAsFile(blob, DATA_IMPORT_TEXT.upload.templateFile);
        } catch (e) {
            setError(dataImportErrorText(e, 'template'));
        } finally {
            setDownloading(false);
        }
    }, [api]);

    return { downloading, error, download };
};
