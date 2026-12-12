'use client';

import { useCallback, useMemo, useState } from 'react';
import {
    DataImportApi,
    dataImportErrorText,
    validateImportFile,
    type DataImportActor,
    type DataImportUpload,
} from '@/modules/entities/data-import';

export interface DataImportUploadResult {
    file: File | null;
    uploading: boolean;
    error: string | null;
    pick: (file: File | null) => void;
    submit: () => Promise<DataImportUpload | null>;
}

/**
 * Выбор файла и предпросмотр: тип и размер проверяются до отправки, ответ
 * бэка (номер загрузки и разбор) отдаётся вызывающему.
 */
export const useDataImportUpload = (actor: DataImportActor | null): DataImportUploadResult => {
    const api = useMemo(() => new DataImportApi(), []);
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const pick = useCallback((next: File | null) => {
        setFile(next);
        setError(next ? validateImportFile(next) : null);
    }, []);

    const submit = useCallback(async (): Promise<DataImportUpload | null> => {
        if (!actor || !file) return null;
        const invalid = validateImportFile(file);
        if (invalid) {
            setError(invalid);
            return null;
        }
        setUploading(true);
        setError(null);
        try {
            const upload = await api.preview(actor, file);
            setFile(null);
            return upload;
        } catch (e) {
            setError(dataImportErrorText(e, 'upload'));
            return null;
        } finally {
            setUploading(false);
        }
    }, [actor, api, file]);

    return { file, uploading, error, pick, submit };
};
