'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { ReportDataNeeds } from '../lib/report-data-needs.util';
import {
    getReportDataDemands,
    reportDataNeedsWith,
    subscribeReportDataDemands,
} from '../model/report-data-demand';

/**
 * Что нужно загрузить сейчас — нужды вкладки и заявки вне её (страница
 * сотрудника) — реактивно: перерисовка и при смене вкладки, и когда заявки
 * появились или снялись (они живут вне стора и меняются в эффектах, уже
 * после рендера).
 */
export const useActiveReportDataNeeds = (): ReportDataNeeds => {
    const tab = useAppSelector(state => state.reportType.current);
    const demands = useSyncExternalStore(
        subscribeReportDataDemands,
        getReportDataDemands,
        getReportDataDemands,
    );
    return useMemo(() => reportDataNeedsWith(tab, demands), [tab, demands]);
};
