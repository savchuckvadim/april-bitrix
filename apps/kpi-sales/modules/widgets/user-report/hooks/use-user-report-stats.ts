'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { IUserReportItem } from '@/modules/entities/user-report/type/user-report.type';
// Прямой путь (не барель фичи): нужен один хук.
import { useReportDataDemand } from '@/modules/feature/report-flow/hooks/use-report-data-demand';
import { selectEventsSourceStatus } from '@/modules/feature/report-flow/model/report-source-status.selectors';
import {
    HeadlineStat,
    headlineUsesTeamReport,
    pickHeadlineStat,
} from '../lib/headline-stat.util';

/** Предварительных цифр нет — нет и колонок, которые ещё считаются. */
const NO_PENDING: readonly string[] = [];

export interface UserReportStatsData {
    headline: HeadlineStat;
    presentations: number;
    invoices: number;
    sales: number;
}

/**
 * Показатели статистики менеджера: заглавный (зависит от типа отчёта —
 * результативные / исходящие / звонки) + презентации/счета/продажи из
 * его событий. Вся выборка стора и вычисления — здесь.
 */
export const useUserReportStats = (
    report: IUserReportItem[],
    userId: number,
): UserReportStatsData => {
    const reportType = useAppSelector(state => state.reportType.current);
    const teamReport = useAppSelector(state => state.report.report);
    // Командный отчёт ещё считается или не загрузился — заглавного числа
    // нет («—»), а не 0: заставка снимается по первому ответу сервера, и
    // страница сотрудника видна раньше событий команды.
    const eventsStatus = useAppSelector(selectEventsSourceStatus);
    const pending = useAppSelector(
        state => state.report.provisional?.pending ?? NO_PENDING,
    );
    const airtimeData = useAppSelector(state => state.airtime.user.data);
    // «Результативные» берутся из командного отчёта по событиям. На страницу
    // сотрудника можно прийти с вкладки, где события не загружались
    // («Дайджест», «AI аналитика»), — заявляем их, иначе показатель был бы 0.
    useReportDataDemand('report', headlineUsesTeamReport(reportType));

    const eventStats = useMemo(() => {
        const presentations = report.filter(
            item =>
                item.sales_kpi_event_type?.value?.name === 'Презентация' &&
                item.sales_kpi_event_action?.value?.name === 'Состоялся',
        ).length;
        const invoices = report.filter(
            item =>
                item.sales_kpi_event_type?.value?.name === 'Счет' &&
                item.sales_kpi_event_action?.value?.name === 'Отправлен',
        ).length;
        const sales = report.filter(
            item => item.sales_kpi_event_type?.value?.name === 'Продажа',
        ).length;
        return { presentations, invoices, sales };
    }, [report]);

    const headline = useMemo(() => {
        const row = airtimeData?.users.find(
            item => Number(item.user.ID) === userId,
        );
        return pickHeadlineStat(
            reportType,
            eventsStatus === 'ready' ? { report: teamReport, pending } : null,
            userId,
            row
                ? {
                      outgoingCount: row.outgoing.count,
                      callsCount: row.callsCount,
                  }
                : null,
        );
    }, [reportType, teamReport, eventsStatus, pending, airtimeData, userId]);

    return { headline, ...eventStats };
};
