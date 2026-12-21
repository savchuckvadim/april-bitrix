'use client';

import React, { useEffect } from 'react';
import { Button } from '@workspace/ui/components/button';
import { RefreshCw } from 'lucide-react';
import { ReportBlockWrapper } from '@/modules/entities/report';
import { exportTableToCSV } from '@/modules/entities/report';
import { ChartsGate, Preloader } from '@/modules/shared';
import { ReportGroupTabs, StructureSection } from '@/modules/feature/report-tabs';
import { EntityRatingChart } from '@/modules/feature/report-rating';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { HintTooltip } from '@workspace/april-ui';
import {
    COMPARISON_MODE_LABELS,
    FINANCE_PERIOD_CAPTION_HINT,
    filterClosedReportByTypes,
    formatFinancePeriodCaption,
    getClosedSales,
    getComparisonClosedSales,
    getHotClients,
    recomputeTotals,
    refreshFinance,
    sliceReportByUserIds,
    type FinanceClosedReport,
} from '@/modules/entities/finance';
import { FinanceSalesSummary } from '@/modules/feature/finance-summary';
import { FinanceMonthlyLineChart } from './components/FinanceMonthlyLineChart';
import { FinanceStructureDonut } from './components/FinanceStructureDonut';
import { FinanceEmployeeTable } from './components/FinanceEmployeeTable';
import { ComparisonToggle } from './components/ComparisonToggle';
import { FinanceTypeFilters } from './components/FinanceTypeFilters';
import { HotClientsWidget } from './HotClientsWidget';
import { buildFinanceRatingDataset } from '../lib/finance-rating.util';
import { financeClosedCsvData } from '../lib/finance-csv.util';

/** Вкладка «Финансы»: закрытые продажи (разбивка+сравнение) + горячие клиенты. */
export const FinanceReport: React.FC = () => {
    const dispatch = useAppDispatch();
    const departmentItems = useAppSelector(state => state.department.items);
    const { status, report: rawReport, error } = useAppSelector(
        state => state.finance.closed,
    );
    const typeFilters = useAppSelector(state => state.finance.typeFilters);
    const saleSourceFilter = useAppSelector(
        state => state.finance.saleSourceFilter,
    );
    // Фильтры по типу договора/клиента и источнику продажи: сделки
    // отфильтрованы, итоги сотрудников пересчитаны (без активных фильтров —
    // исходная ссылка).
    const report = React.useMemo(
        () =>
            rawReport
                ? filterClosedReportByTypes(
                      rawReport,
                      typeFilters,
                      saleSourceFilter,
                  )
                : null,
        [rawReport, typeFilters, saleSourceFilter],
    );
    const comparison = useAppSelector(state => state.finance.comparison);
    // Сравнение фильтруется теми же типами — иначе дельты обманывают.
    const comparisonReport = React.useMemo(() => {
        const base =
            comparison.mode !== 'off' ? comparison.report : null;
        return base
            ? filterClosedReportByTypes(base, typeFilters, saleSourceFilter)
            : null;
    }, [comparison.mode, comparison.report, typeFilters, saleSourceFilter]);
    const comparisonLabel = COMPARISON_MODE_LABELS[comparison.mode];

    // Вкладка монтируется только когда она активна — здесь и грузим данные
    // (thunk-гарды не дадут дублей); фильтры/период берутся из глобального стейта.
    const from = useAppSelector(state => state.report.date.from);
    const to = useAppSelector(state => state.report.date.to);
    const departmentKey = useAppSelector(state =>
        state.department.current.map(user => user.ID).join('_'),
    );
    useEffect(() => {
        if (!from || !to || !departmentKey) return;
        dispatch(getClosedSales());
        dispatch(getHotClients());
        if (comparison.mode !== 'off') {
            dispatch(getComparisonClosedSales());
        }
    }, [dispatch, from, to, departmentKey, comparison.mode]);

    const renderSummary = (data: FinanceClosedReport) => (
        <>
            <FinanceSalesSummary
                totals={data.totals}
                comparisonTotals={comparisonReport?.totals}
                comparisonLabel={comparisonLabel}
            />
            <ChartsGate>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <FinanceMonthlyLineChart
                        report={data}
                        comparisonReport={comparisonReport}
                        comparisonLabel={comparisonLabel}
                    />
                    <FinanceStructureDonut report={data} />
                </div>
            </ChartsGate>
            <FinanceEmployeeTable employees={data.employees} />
        </>
    );

    const renderSection = (data: FinanceClosedReport) => (userIds: Set<number>) => {
        const employees = sliceReportByUserIds(data, userIds);
        const comparisonEmployees = comparisonReport
            ? sliceReportByUserIds(comparisonReport, userIds)
            : null;
        return (
            <>
                <FinanceSalesSummary
                    totals={recomputeTotals(employees)}
                    comparisonTotals={
                        comparisonEmployees
                            ? recomputeTotals(comparisonEmployees)
                            : null
                    }
                    comparisonLabel={comparisonLabel}
                />
                <FinanceEmployeeTable employees={employees} />
            </>
        );
    };

    const ratingFooter =
        (data: FinanceClosedReport, label: string) =>
        (sections: StructureSection[]) => (
            <ChartsGate>
                <div className="mt-6">
                    <EntityRatingChart
                        title={`Победители — ${label} (финансы)`}
                        dataset={buildFinanceRatingDataset(data, departmentItems)}
                        sections={sections}
                    />
                </div>
            </ChartsGate>
        );

    return (
        <div>
            <ReportBlockWrapper
                blockId="finance-closed"
                title="Продажи"
                onDownload={() => {
                    if (report?.employees.length) {
                        exportTableToCSV(
                            financeClosedCsvData(report, departmentItems),
                            'finance-closed.csv',
                        );
                    }
                }}
            >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    {/* <ComparisonToggle /> TODO допилить сравнение периодов обдуманно */}
                    {/* Период расчёта — чтобы сверка с вкладкой AI шла за одинаковое окно. */}
                    <HintTooltip
                        title={FINANCE_PERIOD_CAPTION_HINT.title}
                        lines={[...FINANCE_PERIOD_CAPTION_HINT.lines]}
                    >
                        <span className="cursor-help border-b border-dashed border-muted-foreground/60 text-xs text-muted-foreground">
                            {formatFinancePeriodCaption(from, to)}
                        </span>
                    </HintTooltip>
                    <div className="flex flex-wrap items-center gap-3">
                        <FinanceTypeFilters withSaleSource />
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            onClick={() => dispatch(refreshFinance())}
                        >
                            <RefreshCw className="h-3 w-3" />
                            Пересчитать
                        </Button>
                    </div>
                </div>

                {(status === 'loading' || status === 'idle') && (
                    <div className="flex items-center justify-center gap-3 py-10 text-muted-foreground">
                        <Preloader />
                        <span>Считаем финансовый отчёт…</span>
                    </div>
                )}
                {status === 'error' && (
                    <p className="py-6 text-sm text-destructive">
                        {error || 'Не удалось получить финансовый отчёт'}
                    </p>
                )}
                {status === 'ready' && report && (
                    <ReportGroupTabs
                        presentUserIds={report.employees.map(
                            employee => employee.assignedId,
                        )}
                        renderSummary={() => renderSummary(report)}
                        renderSection={renderSection(report)}
                        renderDepartmentsFooter={ratingFooter(report, 'отделы')}
                        renderGroupsFooter={ratingFooter(report, 'группы')}
                    />
                )}
            </ReportBlockWrapper>

            <HotClientsWidget />
        </div>
    );
};
