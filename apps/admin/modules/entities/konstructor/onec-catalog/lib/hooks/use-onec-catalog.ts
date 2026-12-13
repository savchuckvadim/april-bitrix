'use client';

import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import type {
    OnecCatalogItem,
    OnecCatalogItemPatch,
    OnecCatalogListParams,
    OnecCatalogPage,
    OnecCatalogSummary,
    OnecImportReport,
} from '../../model';
import { OnecCatalogHelper } from '../api/onec-catalog-helper';
import { displayName } from '../onec-catalog-item.util';

const helper = new OnecCatalogHelper();

const ONEC_CATALOG_KEY = ['konstructor-onec-catalog'] as const;
const summaryKey = (portalId: number) =>
    [...ONEC_CATALOG_KEY, 'summary', portalId] as const;
const pageKey = (params: OnecCatalogListParams) =>
    [...ONEC_CATALOG_KEY, 'page', params] as const;

/** Сводка справочников портала. */
export const useOnecCatalogSummary = (portalId: number) =>
    useQuery<OnecCatalogSummary[], Error>({
        queryKey: summaryKey(portalId),
        queryFn: () => helper.summary(portalId),
        enabled: portalId > 0,
    });

/** Страница элементов; прошлая держится, пока грузится следующая. */
export const useOnecCatalogPage = (params: OnecCatalogListParams) =>
    useQuery<OnecCatalogPage, Error>({
        queryKey: pageKey(params),
        queryFn: () => helper.list(params),
        enabled: params.portalId > 0 && Boolean(params.catalog),
        placeholderData: keepPreviousData,
    });

export interface OnecImportInput {
    file: File;
    dryRun: boolean;
}

/**
 * Загрузка выгрузки. Проверка ничего не меняет; запись обновляет сводку и
 * таблицу. Ошибку разбора файла бэк отдаёт 400 с причиной — она уходит в toast.
 */
export const useImportOnecCatalog = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation<OnecImportReport, Error, OnecImportInput>({
        mutationFn: ({ file, dryRun }) => helper.import(portalId, file, dryRun),
        onSuccess: async (_report, { dryRun }) => {
            if (dryRun) return;
            await qc.invalidateQueries({ queryKey: ONEC_CATALOG_KEY });
            toast.success('Справочники 1С сохранены');
        },
        onError: (error, { dryRun }) =>
            toast.error(
                dryRun ? 'Файл не прошёл проверку' : 'Справочники не сохранены',
                { description: getApiErrorMessage(error) },
            ),
    });
};

export interface OnecPatchInput {
    id: string;
    patch: OnecCatalogItemPatch;
}

/** Ручная правка или восстановление элемента. */
export const usePatchOnecCatalogItem = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation<OnecCatalogItem, Error, OnecPatchInput>({
        mutationFn: ({ id, patch }) => helper.patch(portalId, id, patch),
        onSuccess: async (item, { patch }) => {
            await qc.invalidateQueries({ queryKey: ONEC_CATALOG_KEY });
            toast.success(
                patch.restore
                    ? `Элемент «${displayName(item.name)}» восстановлен`
                    : `Элемент «${displayName(item.name)}» сохранён`,
            );
        },
        onError: error =>
            toast.error('Элемент не сохранён', {
                description: getApiErrorMessage(error),
            }),
    });
};
