'use client';
import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { reportActions } from './report-slice';
import { getFiltredrReport, getMediumData, getTotalData } from '../lib/report';
import {
    resolvePendingCell,
    splitPendingColumns,
} from '../lib/report-pending.util';

/** Нет предварительных цифр — нет и колонок, которые ещё считаются. */
const NO_PENDING: readonly string[] = [];

export const useReport = () => {
    const dispatch = useAppDispatch();
    const reportState = useAppSelector(state => state.report);
    const department = useAppSelector(state => state.department.current);
    const pending = reportState.provisional?.pending ?? NO_PENDING;


    // Загрузка/сохранение отчёта — в feature/report-flow (useReportFlow);
    // правка фильтра (период, сотрудники, действия) — через черновик в
    // feature/report-flow (useReportFilterDraft). Здесь только состояние
    // сущности и её чистые операции.
    const handleSetCurrentReportItem = (userId: number) => {
        dispatch(reportActions.setCurrentReportItem(userId));
    };

    const isNoReportData = useMemo(() => {
        return reportState.report.length === 0;
    }, [reportState.report.length]);

    // Колонки, которые ещё считаются (предварительные цифры), — отдельно:
    // в строках их нет, поэтому ни итоги, ни графики, ни рейтинги, ни CSV
    // не покажут вместо них ноль; таблицы событий дописывают их «…».
    const { report: filtredReport, pendingColumns } = useMemo(() => {
        return splitPendingColumns(
            getFiltredrReport(
                reportState.report,
                department,
                reportState.actions.current,
                reportState.filter,
            ),
            pending,
        );
    }, [
        reportState.report,
        department,
        reportState.actions.current,
        reportState.filter,
        pending,
    ]);

    const totalKPI = getTotalData(filtredReport);
    const mediumKPI = getMediumData(filtredReport, totalKPI);

    return {
        report: filtredReport,
        /** Выбранные колонки, которые ещё считаются: в таблицах событий — «…». */
        pendingColumns,
        /**
         * Вид их ячеек: «…» — итог ждём; «—» с подсказкой про «Повторить» —
         * итог не пришёл (запрос упал, опрос остановлен), число само не
         * появится.
         */
        pendingCell: resolvePendingCell(reportState.failure !== null),
        totalKPI,
        mediumKPI,
        isLoading: reportState.isLoading,
        isFetched: reportState.isFetched,
        /** Сервер уже отвечал с открытия страницы (хоть «в очереди»). */
        isAnswered: reportState.isAnswered,
        /** Запрос событий по действующему фильтру упал (сам не повторяется). */
        failure: reportState.failure,
        /** Запрос нового периода запланирован (стрелки) — данные ещё прежние. */
        isPeriodRequestScheduled: reportState.isPeriodRequestScheduled,
        isNoReportData,
        date: reportState.date,
        actions: reportState.actions,
        isFilterLoading: reportState.isFilterLoading,
        handleSetCurrentReportItem,
    };
};
