'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { KPI_DAY_STORE_TEXT } from '../../consts/kpi-day-store.const';
import { KPI_DAY_STORE_JOBS_STATUS, type KpiDayStorePeriod } from '../../model';
import { KpiDayStoreHelper } from '../api/kpi-day-store-helper';
import { jobsResultText } from '../kpi-day-store-view';

const helper = new KpiDayStoreHelper();
const KEY = ['kpi-day-store-status'] as const;

/** Состояние дней периода (только чтение базы; Битрикс не трогается). */
export const useKpiDayStoreStatus = (period: KpiDayStorePeriod) =>
    useQuery({
        queryKey: [...KEY, period.domain, period.from, period.to],
        queryFn: () => helper.status(period),
        enabled: !!period.domain,
        retry: false,
    });

/**
 * Загрузка истории и перечитка: ответ сервера (в т. ч. «уже идёт») — в
 * уведомлении словами, состояние дней перечитывается.
 */
export const useKpiDayStoreJobs = () => {
    const qc = useQueryClient();
    const onSuccess = (
        result: Awaited<ReturnType<KpiDayStoreHelper['backfill']>>,
    ) => {
        const text = jobsResultText(result);
        if (result.status === KPI_DAY_STORE_JOBS_STATUS.alreadyRunning)
            toast.warning(text);
        else toast.success(text);
        void qc.invalidateQueries({ queryKey: KEY });
    };
    const onError = (error: unknown) =>
        toast.error(KPI_DAY_STORE_TEXT.actionError, {
            description: getApiErrorMessage(error),
        });

    const backfill = useMutation({
        mutationFn: (period: KpiDayStorePeriod) => helper.backfill(period),
        onSuccess,
        onError,
    });
    const resync = useMutation({
        mutationFn: (request: KpiDayStorePeriod & { force: boolean }) =>
            helper.resync(request),
        onSuccess,
        onError,
    });
    return { backfill, resync };
};
