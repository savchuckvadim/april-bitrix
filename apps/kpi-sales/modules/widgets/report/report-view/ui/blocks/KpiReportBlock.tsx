'use client';
import {
    useReport,
    KPIReportTable,
    KPIReportTotalTable,
    KPIReportTotalChart,
    KPISingleActionChart,
    Graphics,
    ReportBlockWrapper,
    exportTableToCSV,
    getReportTableData,
} from '@/modules/entities/report';
import { ReportGroupTabs } from '@/modules/feature/report-tabs';
import {
    buildKpiRatingDataset,
    labelRatingDataset,
} from '@/modules/feature/report-rating';
import { useIndicatorLabeler } from '@/modules/feature/portal-view';
import { ConversionTableSettings } from '@/modules/feature/report-conversions/ui/ConversionTableSettings';
import { useTableConversionAnnotations } from '@/modules/feature/report-conversions/hooks/use-conversions.hook';
import { usePlanAnnotations, usePlanColumns } from '@/modules/feature/plans';
import { useReportTableView } from '@/modules/feature/report-table-view';
import { ChartsGate, labelTableData } from '@/modules/shared';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь до селектора, не барель фичи.
import { selectEventsSourceStatus } from '@/modules/feature/report-flow/model/report-source-status.selectors';
// Прямой путь (не барель фичи): нужен один хук.
import { useCsvDownloadReady } from '@/modules/feature/download/model/use-csv-download-ready';
import { useReportBlockView } from '../../hooks/use-report-block-view';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { splitTmcRows } from '../../lib/tmc-rows.util';
import { KpiReportSkeleton } from './KpiReportSkeleton';
import { RatingFooter } from './RatingFooter';
import { ReportBlockState } from './ReportBlockState';

/**
 * KPI-отчёт по событиям: вкладки разбивки (сводный/отделы/группы) с
 * рейтингами-победителями. wrapped — в сворачиваемом блоке с CSV-экспортом
 * (режим «Все отчеты»). Свои названия показателей портала — в таблицах,
 * графиках, рейтингах и CSV (данные и выбор — по исходным).
 *
 * Пока цифр нет (selectEventsSourceStatus) — своё состояние блока, а не
 * заставка на всю страницу: «Считаем события…» с каркасом таблицы (имена из
 * структуры и прочерки), при долгом расчёте — подсказка; не загрузились —
 * текст про «Повторить» над отчётом; ответ пустой — «нет данных».
 * Предварительные цифры (отчёт по частям) показываются как цифры: колонки,
 * которые ещё считаются, в таблицах — «…», а в графиках, рейтингах и CSV
 * их нет вовсе (useReport отдаёт строки без них); подпись времени — в шапке.
 * CSV — по правилу Excel: пока цифры не окончательные (предварительные,
 * снимок прошлого раза, считаются), кнопка неактивна — в файле не было бы
 * ни пометки, ни колонок, которые ещё считаются. Итог не пришёл — ячейки
 * этих колонок «—» с подсказкой про «Повторить», а не «…».
 */
export const KpiReportBlock = ({ wrapped = false }: { wrapped?: boolean }) => {
    const { report, pendingColumns, pendingCell } = useReport();
    const departments = useAppSelector(state => state.department.departments);
    const isCsvReady = useCsvDownloadReady('events');
    const eventsStatus = useAppSelector(selectEventsSourceStatus);
    const { view, isLongWait } = useReportBlockView(
        eventsStatus,
        report.length > 0,
    );
    const labelOf = useIndicatorLabeler();
    // Аннотации «% конверсии» для ячеек таблиц (undefined = выкл).
    const annotations = useTableConversionAnnotations('kpi');
    const ratingDataset = labelRatingDataset(
        buildKpiRatingDataset(report),
        labelOf,
    );
    // ID сотрудников в данных — для скрытия пустых секций разбивки.
    const presentUserIds = report.map(row => Number(row.user?.ID ?? row.id));
    // Колонки планов слева от факта (настройка портала «Все»/«События»;
    // undefined — выключены) и итог плана в итоговых таблицах.
    const planColumns = usePlanColumns('events', presentUserIds);
    // План-аннотации «⌖ план · %» (undefined — планы скрыты/не настроены);
    // у показателя с колонкой плана — только «⌖ %».
    const planAnnotations = usePlanAnnotations(
        ['kpi'],
        presentUserIds,
        planColumns?.planCodes,
    );

    // Вид таблиц: закреплённые имя и шапка, группы колонок, личные шапка и заливка
    const tableView = useReportTableView();

    const totalTable = (rows: typeof report) => (
        <KPIReportTotalTable
            report={rows}
            pendingColumns={pendingColumns}
            pendingCell={pendingCell}
            labelOf={labelOf}
            withPlanTotals={planColumns?.applyToTotals}
            withTableView={tableView}
        />
    );

    // Презентация по заявке ТМЦ стоит и у менеджера, и у сотрудника ТМЦ —
    // итог отдела считаем без ТМЦ, ниже отдельный.
    const renderTotals = (rows: typeof report) => {
        const split = splitTmcRows(rows, departments);
        if (!split) return totalTable(rows);
        return (
            <>
                {totalTable(split.sales)}
                <p className="mt-2 text-sm text-muted-foreground">
                    {REPORT_BLOCKS_TEXT.tmcTotal}
                </p>
                {totalTable(split.tmc)}
            </>
        );
    };

    const renderSummary = () => (
        <>
            <ConversionTableSettings scope="kpi" />
            <KPIReportTable
                report={report}
                pendingColumns={pendingColumns}
                pendingCell={pendingCell}
                annotations={annotations}
                planAnnotations={planAnnotations}
                labelOf={labelOf}
                withPlanColumns={planColumns?.applyToRows}
                withTableView={tableView}
            />
            <ChartsGate>
                <div className="mt-3">
                    <Graphics report={report} labelOf={labelOf} />
                </div>
            </ChartsGate>
            {renderTotals(report)}
            <ChartsGate>
                <KPIReportTotalChart
                    report={splitTmcRows(report, departments)?.sales ?? report}
                    labelOf={labelOf}
                />
                <div className="mt-3">
                    <KPISingleActionChart report={report} labelOf={labelOf} />
                </div>
            </ChartsGate>
        </>
    );

    const renderSection = (userIds: Set<number>) => {
        const sectionReport = report.filter(row =>
            userIds.has(Number(row.user?.ID ?? row.id)),
        );
        return (
            <>
                <KPIReportTable
                    report={sectionReport}
                    pendingColumns={pendingColumns}
                    pendingCell={pendingCell}
                    annotations={annotations}
                    planAnnotations={planAnnotations}
                    labelOf={labelOf}
                    withPlanColumns={planColumns?.applyToRows}
                    withTableView={tableView}
                />
                {renderTotals(sectionReport)}
            </>
        );
    };

    const renderRating =
        (entityLabel: string) =>
        (sections: Parameters<typeof RatingFooter>[0]['sections']) => (
            <RatingFooter
                dataset={ratingDataset}
                entityLabel={entityLabel}
                sections={sections}
                managersWidget={
                    <KPISingleActionChart report={report} labelOf={labelOf} />
                }
            />
        );

    const content =
        view === 'data' ? (
            <ReportGroupTabs
                presentUserIds={presentUserIds}
                renderSummary={renderSummary}
                renderSection={renderSection}
                renderDepartmentsFooter={renderRating('отделы')}
                renderGroupsFooter={renderRating('группы')}
            />
        ) : (
            <ReportBlockState
                view={view}
                pendingText={REPORT_BLOCKS_TEXT.eventsPending}
                failedText={REPORT_BLOCKS_TEXT.eventsFailed}
                isLongWait={isLongWait}
                skeleton={<KpiReportSkeleton />}
            />
        );

    if (!wrapped) return content;

    return (
        <ReportBlockWrapper
            blockId="kpi-report"
            title="KPI отчет по событиям"
            downloadDisabled={!isCsvReady}
            onDownload={() => {
                exportTableToCSV(
                    labelTableData(getReportTableData(report), labelOf),
                    'kpi-report-managers.csv',
                );
            }}
        >
            {content}
        </ReportBlockWrapper>
    );
};
