'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { KpiTaskStoreReloadRequest } from '../../model';
import { KpiTaskStoreHelper } from '../api/kpi-task-store-helper';

const helper = new KpiTaskStoreHelper();
const KEY = ['kpi-task-store-status'] as const;

/** Состояние хранилища задач портала (только чтение базы; Битрикс не трогается). */
export const useKpiTaskStoreStatus = (domain: string) =>
    useQuery({
        queryKey: [...KEY, domain],
        queryFn: () => helper.status(domain),
        enabled: !!domain,
        retry: false,
    });

/**
 * Перечитка задач: ставится в очередь, ручка отвечает сразу; состояние
 * перечитывается — в нём видно, что проход пошёл.
 */
export const useKpiTaskStoreReload = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (request: KpiTaskStoreReloadRequest) =>
            helper.reload(request),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEY });
        },
    });
};
