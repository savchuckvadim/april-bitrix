'use client'
import React, { useMemo } from 'react';
import { ReportCallingData } from "@/modules/entities/calling-statistics";
import { getCallingStatisticsTableData } from "@/modules/entities/calling-statistics/lib/ui-util";
import { getReportTableData } from "@/modules/entities/report/lib/ui-util";
import { ReportData } from "@/modules/entities/report/model/types/report/report-type";
import {
    ChartsGate,
    RTable,
    RTableAnnotation,
    type TableRowsDecorator,
    type TableTotalsDecorator,
    type TableViewDecorator,
} from "@/modules/shared";
import { labelTableRows } from "@/modules/shared/lib/indicator-labels";
import { useIndicatorLabeler } from "@/modules/feature/portal-view";
import { getMergedReportsData } from "../lib/merge-reports.util";
import {
    getMergedColumnNames,
    selectMergedTableRows,
} from "../lib/merged-table-selection.util";
import { getMergedColumnLabels } from "../lib/merged-labels.util";
import { MergedColumnsSelect } from "./MergedColumnsSelect";
import { MergedReportChart } from "./MergedReportChart";
import { MergedReportTotalTable } from "./MergedReportTotalTable";
import { MergedReportTotalChart } from "./MergedReportTotalChart";
import { useMergedReport } from '../hooks/merged-report.hook';
import { useAppSelector, selectIsPublic } from '@/modules/app';


interface MergedReportTableProps {
    report: ReportData[];
    callingsReport: ReportCallingData[];
    /** Аннотации ячеек таблицы (% конверсий). */
    annotations?: Map<string, RTableAnnotation>;
    /** План-аннотации («⌖ план · %») — отдельная подстрока. */
    planAnnotations?: Map<string, RTableAnnotation>;
    /** Колонки планов слева от факта — после отбора «Колонок» (план уходит с фактом). */
    withPlanColumns?: TableRowsDecorator;
    /** Итог плана слева от итога факта. */
    withPlanTotals?: TableTotalsDecorator;
    /** Вид таблиц (закрепления, группы колонок, шапка, заливка); нет — как раньше. */
    withTableView?: TableViewDecorator;
}


/**
 * Объединённая таблица с графиками. Сотрудников задаёт главный фильтр
 * отчёта (в таблице все, кто в нём); колонки настраиваются списком
 * «Колонки» над таблицей. На публичной странице выбор сотрудников
 * приходит из снимка ссылки, а колонки зритель меняет у себя.
 *
 * Свои названия портала — только в выводе (шапка, «Колонки», графики,
 * итог): объединение и выбор колонок идут по исходным названиям.
 */
export const MergedReportTable: React.FC<MergedReportTableProps> = ({
    report,
    callingsReport,
    annotations,
    planAnnotations,
    withPlanColumns,
    withPlanTotals,
    withTableView,
}) => {
    const { selectedUsers, selectedActions, setSelectedActions } = useMergedReport();
    const isPublic = useAppSelector(selectIsPublic);
    const labelOf = useIndicatorLabeler();
    // Вычисляем данные (всегда, даже если нет данных)
    const tableKpiData = useMemo(() => {
        if (!report || (report.length && !report[0]?.kpi)) return null;
        return getReportTableData(report);
    }, [report]);

    const tableCallingsData = useMemo(() => {
        if (!callingsReport) return null;
        return getCallingStatisticsTableData(callingsReport);
    }, [callingsReport]);

    // Сотрудник из одного источника остаётся строкой с нулями по другому,
    // поэтому «нет данных» — только когда пусты оба источника.
    const mergedReportsData = useMemo(() => {
        if (!tableKpiData || !tableCallingsData) return null;
        if (!tableKpiData.data.length && !tableCallingsData.data.length) return null;
        return getMergedReportsData(tableKpiData, tableCallingsData);
    }, [tableKpiData, tableCallingsData]);

    const columns = useMemo(
        () => getMergedColumnNames(mergedReportsData?.data ?? []),
        [mergedReportsData],
    );

    // Пустой выбор сотрудников и показателей — без ограничения.
    const filteredData = useMemo(
        () =>
            selectMergedTableRows(mergedReportsData?.data ?? [], {
                selectedUsers,
                selectedActions,
            }),
        [mergedReportsData, selectedUsers, selectedActions],
    );

    // Для показа: подписи «Колонок» и строки таблицы со своими названиями,
    // затем колонки планов (после отбора — план уходит вместе с фактом)
    const columnLabels = useMemo(
        () => getMergedColumnLabels(mergedReportsData?.data ?? [], labelOf),
        [mergedReportsData, labelOf],
    );
    const displayRows = useMemo(() => {
        const labeled = labelTableRows(filteredData, labelOf);
        return withPlanColumns ? withPlanColumns(labeled) : labeled;
    }, [filteredData, labelOf, withPlanColumns]);
    // Вид — последним шагом: группы и заливка видят и колонки планов
    const view = useMemo(() => withTableView?.(displayRows), [withTableView, displayRows]);

    // Ранний return ПОСЛЕ всех хуков
    if (!mergedReportsData) {
        return <div>Нет данных для отображения</div>;
    }

    return (
        <div className="space-y-4">
            <MergedColumnsSelect
                columns={columns}
                selectedActions={selectedActions}
                onChange={setSelectedActions}
                columnLabels={columnLabels}
            />

            {tableKpiData && (
                <RTable
                    code={tableKpiData.code}
                    firstCellName={tableKpiData.firstCellName}
                    data={view?.rows ?? displayRows}
                    withLink={!isPublic}
                    annotations={annotations}
                    planAnnotations={planAnnotations}
                    {...view?.layout}
                />
            )}
            <ChartsGate>
                <MergedReportChart
                    data={filteredData}
                    selectedActions={selectedActions}
                    labelOf={labelOf}
                />
            </ChartsGate>

            <MergedReportTotalTable
                data={filteredData}
                selectedActions={selectedActions}
                labelOf={labelOf}
                withPlanTotals={withPlanTotals}
                withTableView={withTableView}
            />

            <ChartsGate>
                <MergedReportTotalChart
                    data={filteredData}
                    selectedActions={selectedActions}
                    labelOf={labelOf}
                />
            </ChartsGate>
        </div>
    );
};
