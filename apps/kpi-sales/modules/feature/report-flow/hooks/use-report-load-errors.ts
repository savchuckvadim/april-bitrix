'use client';

import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { failedReportSources } from '../lib/report-source-status.util';
import { retryFailedReportData } from '../model/retry-failed-report-data.thunk';
import { useActiveReportDataNeeds } from './use-active-report-data-needs';

/**
 * Ошибки загрузки отчёта для экрана: какие из нужных сейчас источников
 * (события, звонки) не загрузились по действующему фильтру, и «Повторить» —
 * явный повтор только их. Сами упавшие запросы не повторяются (см.
 * needsRequest), поэтому без кнопки экран остался бы без цифр.
 *
 * Нужды — реактивные (вкладка и заявки страницы сотрудника): плашка видна
 * ровно там, где «Повторить» что-то запросит. В окне ~400 мс после стрелок
 * плашки нет: ошибка относится к прежнему периоду, а подпись уже новая.
 */
export const useReportLoadErrors = () => {
    const dispatch = useAppDispatch();
    const needs = useActiveReportDataNeeds();
    const reportFailure = useAppSelector(state => state.report.failure);
    const callingFailure = useAppSelector(
        state => state.callingStatistics.failure,
    );
    const isPeriodRequestScheduled = useAppSelector(
        state => state.report.isPeriodRequestScheduled,
    );

    const failed = useMemo(
        () =>
            failedReportSources(
                needs,
                { report: reportFailure, calling: callingFailure },
                isPeriodRequestScheduled,
            ),
        [needs, reportFailure, callingFailure, isPeriodRequestScheduled],
    );

    const retry = useCallback(() => {
        dispatch(retryFailedReportData());
    }, [dispatch]);

    return { failed, retry };
};
