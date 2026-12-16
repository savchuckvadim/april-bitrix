'use client';

import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { failedReportSources } from '../lib/report-source-status.util';
import { activeReportDataNeeds } from '../model/report-data-demand';
import { retryFailedReportData } from '../model/retry-failed-report-data.thunk';

/**
 * Ошибки загрузки отчёта для экрана: какие из нужных сейчас источников
 * (события, звонки) не загрузились по действующему фильтру, и «Повторить» —
 * явный повтор только их. Сами упавшие запросы не повторяются (см.
 * needsRequest), поэтому без кнопки экран остался бы без цифр.
 */
export const useReportLoadErrors = () => {
    const dispatch = useAppDispatch();
    const tab = useAppSelector(state => state.reportType.current);
    const reportFailed = useAppSelector(state => state.report.isFailed);
    const callingFailed = useAppSelector(
        state => state.callingStatistics.isFailed,
    );

    const failed = useMemo(
        () =>
            failedReportSources(activeReportDataNeeds(tab), {
                report: reportFailed,
                calling: callingFailed,
            }),
        [tab, reportFailed, callingFailed],
    );

    const retry = useCallback(() => {
        dispatch(retryFailedReportData());
    }, [dispatch]);

    return { failed, retry };
};
