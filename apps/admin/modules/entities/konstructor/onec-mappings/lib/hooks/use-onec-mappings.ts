'use client';

import {
    useMutation,
    useQueries,
    useQuery,
    useQueryClient,
    type UseQueryResult,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import type {
    OnecMappingChange,
    OnecMappingCount,
    OnecMappingEntityType,
    OnecMappingRow,
    OnecPickItem,
} from '../../model';
import { OnecMappingsHelper } from '../api/onec-mappings-helper';

const helper = new OnecMappingsHelper();

const ONEC_MAPPINGS_KEY = ['konstructor-onec-mappings'] as const;
const rowsKey = (portalId: number, entityType: OnecMappingEntityType) =>
    [...ONEC_MAPPINGS_KEY, 'rows', portalId, entityType] as const;
const pickKey = (portalId: number, catalog: string) =>
    [...ONEC_MAPPINGS_KEY, 'pick', portalId, catalog] as const;

/** Справочники меняются только загрузкой выгрузки — пять минут без повторного запроса. */
const PICK_STALE_MS = 5 * 60_000;

/** Строки соответствий вкладки. */
export const useOnecMappingRows = (portalId: number, entityType: OnecMappingEntityType) =>
    useQuery<OnecMappingRow[], Error>({
        queryKey: rowsKey(portalId, entityType),
        queryFn: () => helper.rows(portalId, entityType),
        enabled: portalId > 0,
    });

interface PickItemsData {
    catalog: string;
    items: OnecPickItem[];
}

export interface OnecPickItemsState {
    byCatalog: Readonly<Record<string, readonly OnecPickItem[]>>;
    isLoading: boolean;
    error: Error | null;
}

/**
 * Сборка результатов по справочникам. Функция модульная: при той же ссылке
 * react-query пересобирает результат, только когда меняются сами запросы.
 */
const combinePickItems = (
    results: UseQueryResult<PickItemsData, Error>[],
): OnecPickItemsState => ({
    byCatalog: Object.fromEntries(
        results.flatMap((result): Array<[string, OnecPickItem[]]> =>
            result.data ? [[result.data.catalog, result.data.items]] : [],
        ),
    ),
    isLoading: results.some(result => result.isLoading),
    error: results.find(result => result.error)?.error ?? null,
});

/** Элементы справочников вкладки для выбора в ячейках — по запросу на справочник. */
export const useOnecPickItems = (portalId: number, catalogs: readonly string[]) =>
    useQueries({
        queries: catalogs.map(catalog => ({
            queryKey: pickKey(portalId, catalog),
            queryFn: async (): Promise<PickItemsData> => ({
                catalog,
                items: await helper.catalogItems(portalId, catalog),
            }),
            enabled: portalId > 0,
            staleTime: PICK_STALE_MS,
        })),
        combine: combinePickItems,
    });

/**
 * Записать черновик. Ответ показывается по факту: 400 бэка (чужой
 * справочник, папка, нет элемента) уходит в toast с причиной.
 */
export const useWriteOnecMappings = (portalId: number, entityType: OnecMappingEntityType) => {
    const qc = useQueryClient();
    return useMutation<OnecMappingCount, Error, OnecMappingChange[]>({
        mutationFn: changes => helper.write(portalId, entityType, changes),
        onSuccess: async result => {
            await qc.invalidateQueries({ queryKey: rowsKey(portalId, entityType) });
            toast.success(`Соответствия сохранены: ${result.count}`);
        },
        onError: error =>
            toast.error('Соответствия не сохранены', {
                description: getApiErrorMessage(error),
            }),
    });
};

/** Заполнить пустые ячейки подсказками и перечитать вкладку. */
export const useAutoFillOnecMappings = (portalId: number, entityType: OnecMappingEntityType) => {
    const qc = useQueryClient();
    return useMutation<OnecMappingCount, Error, void>({
        mutationFn: () => helper.autoFill(portalId, entityType),
        onSuccess: async result => {
            await qc.invalidateQueries({ queryKey: rowsKey(portalId, entityType) });
            if (result.count > 0) toast.success(`Заполнено подсказками: ${result.count}`);
            else toast.info('Пустых ячеек с подсказкой не нашлось');
        },
        onError: error =>
            toast.error('Подсказки не применились', {
                description: getApiErrorMessage(error),
            }),
    });
};
