'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { READY_PLANS_ENSURE_DELAY_MS } from '../lib/plans-by-day.consts';
import { ensureReadyPlans } from '../model/ready-plans.thunks';

/**
 * Дозапрос готовых планов периода (планы по дням) для экрана, которому их
 * не принёс ответ отчёта: дайджест, отчёт сотрудника, отчёт после правки
 * норм. С небольшой паузой и не во время расчёта отчёта: ответ отчёта
 * обычно приносит планы сам, лишний запрос не нужен.
 */
export const useEnsureReadyPlans = (
    userIds: readonly number[],
    from: string,
    to: string,
): void => {
    const dispatch = useAppDispatch();
    const byDay = useAppSelector(state => state.plans.byDay);
    const reportLoading = useAppSelector(state => state.report.isLoading);
    const idsKey = [...new Set(userIds)].sort((a, b) => a - b).join(',');

    useEffect(() => {
        if (!byDay || reportLoading || !idsKey || !from || !to) return;
        const ids = idsKey.split(',').map(Number);
        const timer = setTimeout(
            () => void dispatch(ensureReadyPlans(ids, from, to)),
            READY_PLANS_ENSURE_DELAY_MS,
        );
        return () => clearTimeout(timer);
    }, [dispatch, byDay, reportLoading, idsKey, from, to]);
};
