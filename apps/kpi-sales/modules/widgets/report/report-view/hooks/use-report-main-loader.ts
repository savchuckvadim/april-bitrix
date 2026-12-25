'use client';

import { useEffect, useState } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямые пути до селекторов и правил, не барель фичи.
import { getReportDataNeeds } from '@/modules/feature/report-flow/lib/report-data-needs.util';
import { resolveReportFlowRequestKey } from '@/modules/feature/report-flow/model/report-queue.util';
import {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from '@/modules/feature/report-flow/model/report-source-status.selectors';
import {
    resolveReportMainLoader,
    type ReportMainLoaderState,
} from '../lib/report-main-loader.util';
import { rememberReportWait } from '../lib/report-wait.memory';

/**
 * Состояние главного лоадера тела отчёта. Ожидание считается по обоим
 * источникам сразу, поэтому смена вкладки отсчёт не сбрасывает.
 */
export const useReportMainLoader = (): ReportMainLoaderState => {
    const reportType = useAppSelector(state => state.reportType.current);
    const eventsStatus = useAppSelector(selectEventsSourceStatus);
    const callingsStatus = useAppSelector(selectCallingsSourceStatus);
    const isEventsFetched = useAppSelector(state => state.report.isFetched);
    const isCallingsFetched = useAppSelector(
        state => state.callingStatistics.isFetched,
    );
    const requestKey = useAppSelector(
        state =>
            resolveReportFlowRequestKey(
                state.report.date,
                state.department.current,
                state.department.items,
            ) ?? '',
    );
    const [tick, setTick] = useState(0);

    const now = Date.now();
    const loader = resolveReportMainLoader(
        getReportDataNeeds(reportType).blocking,
        {
            report: {
                isFetched: isEventsFetched,
                wait: rememberReportWait(
                    'report',
                    eventsStatus,
                    requestKey,
                    now,
                ),
            },
            calling: {
                isFetched: isCallingsFetched,
                wait: rememberReportWait(
                    'calling',
                    callingsStatus,
                    requestKey,
                    now,
                ),
            },
        },
        now,
    );

    // tick в зависимостях: таймер, сработавший чуть раньше срока, ставится снова.
    const { changesAt } = loader;
    useEffect(() => {
        if (changesAt === null) return;
        const timer = setTimeout(
            () => setTick(value => value + 1),
            Math.max(0, changesAt - Date.now()),
        );
        return () => clearTimeout(timer);
    }, [changesAt, tick]);

    return loader;
};
