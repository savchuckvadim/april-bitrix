'use client';

import { useCallback, useMemo, useState } from 'react';
import {
    DATA_IMPORT_TEXT,
    DataImportApi,
    dataImportErrorText,
    type DataImportTemplateFormat,
} from '@/modules/entities/data-import';
import { saveBlobAsFile } from '../lib/save-blob';

export interface DataImportTemplateResult {
    /** Какой шаблон сейчас качается (null — ни один). */
    downloading: DataImportTemplateFormat | null;
    error: string | null;
    download: (format: DataImportTemplateFormat) => Promise<void>;
}

const TEMPLATE_FILE_NAME: Record<DataImportTemplateFormat, string> = {
    xlsx: DATA_IMPORT_TEXT.upload.templateFile,
    csv: DATA_IMPORT_TEXT.upload.templateFileCsv,
};

/** «Шаблон Excel» / «Шаблон CSV»: файл с бэка сохраняется под русским именем. */
export const useDataImportTemplate = (): DataImportTemplateResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const [downloading, setDownloading] =
        useState<DataImportTemplateFormat | null>(null);
    const [error, setError] = useState<string | null>(null);

    const download = useCallback(async (format: DataImportTemplateFormat) => {
        setDownloading(format);
        setError(null);
        try {
            const blob = await api.downloadTemplate(format);
            saveBlobAsFile(blob, TEMPLATE_FILE_NAME[format]);
        } catch (e) {
            setError(dataImportErrorText(e, 'template'));
        } finally {
            setDownloading(null);
        }
    }, [api]);

    return { downloading, error, download };
};
