'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { DATA_IMPORT_TEXT } from '../../consts/data-import.const';
import { DataImportHelper } from '../api/data-import-helper';
import type {
    DataImportFieldsResponse,
    DataImportInstallRequest,
    DataImportMappingRequest,
} from '../../model';

const helper = new DataImportHelper();
const KEY = ['data-import-fields'] as const;

const queryKey = (domain: string | undefined) => [...KEY, domain] as const;

/** Колонки импорта портала. Поля Битрикса сервер читает при каждом запросе. */
export const useDataImportFields = (domain: string | undefined) =>
    useQuery({
        queryKey: queryKey(domain),
        queryFn: () => helper.list(domain as string),
        enabled: !!domain,
    });

/**
 * «Обновить»: перечитать поля мимо кэшей сервера (после правки полей в
 * Битриксе руками) и положить ответ в кэш списка.
 */
export const useRefreshDataImportFields = (domain: string | undefined) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => helper.list(domain as string, true),
        onSuccess: (data: DataImportFieldsResponse) =>
            qc.setQueryData(queryKey(domain), data),
        onError: error =>
            toast.error(DATA_IMPORT_TEXT.loadError, {
                description: getApiErrorMessage(error),
            }),
    });
};

/** Сопоставить колонку с полем портала (или убрать — fieldName null). */
export const useSaveDataImportMapping = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (request: DataImportMappingRequest) =>
            helper.saveMapping(request),
        onSuccess: (_row, request) => {
            toast.success(
                request.fieldName
                    ? DATA_IMPORT_TEXT.mapped
                    : DATA_IMPORT_TEXT.unmapped,
            );
            void qc.invalidateQueries({ queryKey: queryKey(request.domain) });
        },
        onError: error =>
            toast.error(DATA_IMPORT_TEXT.saveError, {
                description: getApiErrorMessage(error),
            }),
    });
};

/** Поставить на портал наше поле колонки. */
export const useInstallDataImportField = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (request: DataImportInstallRequest) =>
            helper.install(request),
        onSuccess: (result, request) => {
            toast.success(
                result.changed
                    ? DATA_IMPORT_TEXT.installed
                    : DATA_IMPORT_TEXT.alreadyInstalled,
            );
            void qc.invalidateQueries({ queryKey: queryKey(request.domain) });
        },
        onError: error =>
            toast.error(DATA_IMPORT_TEXT.installError, {
                description: getApiErrorMessage(error),
            }),
    });
};
