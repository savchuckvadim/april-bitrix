'use client';
import {
    useReport,
    ReportBlockWrapper,
    exportTableToCSV,
    getReportTableData,
} from '@/modules/entities/report';
import {
    ReportCallingData,
    getCallingStatisticsTableData,
    useCallingStatistics,
} from '@/modules/entities/calling-statistics';
import { ReportGroupTabs } from '@/modules/feature/report-tabs';
import {
    MergedReportTable,
    MergedSectionTable,
} from '@/modules/feature/merged-kpi-calling-report';
import { MergedSingleActionChart } from '@/modules/feature/merged-kpi-calling-report/ui/MergedSingleActionChart';
import { getMergedReportsData } from '@/modules/feature/merged-kpi-calling-report/lib/merge-reports.util';
import {
    applyMergedSelection,
    buildMergedRatingDataset,
    callingRowUserId,
    labelRatingDataset,
} from '@/modules/feature/report-rating';
import { useIndicatorLabeler } from '@/modules/feature/portal-view';
import { ConversionTableSettings } from '@/modules/feature/report-conversions/ui/ConversionTableSettings';
import { useTableConversionAnnotations } from '@/modules/feature/report-conversions/hooks/use-conversions.hook';
import { usePlanAnnotations, usePlanColumns } from '@/modules/feature/plans';
import { useReportTableView } from '@/modules/feature/report-table-view';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { ChartsGate, SourceStatusNote, labelTableData } from '@/modules/shared';
// Прямой путь до селектора, не барель фичи.
import { selectCallingsSourceStatus } from '@/modules/feature/report-flow/model/report-source-status.selectors';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { RatingFooter } from './RatingFooter';

/**
 * Объединённый отчёт KPI + звонки: вкладки разбивки с рейтингами
 * (датасет дополнительно режется выбором показателей таблицы из
 * mergedReport-слайса). wrapped — в сворачиваемом блоке с CSV-экспортом.
 *
 * Пока статистика звонков загружается, объединять не с чем (страницу
 * блокируют события, звонки идут следом) — вместо пустого блока
 * показывается индикатор загрузки. Не загрузилась — короткий текст про
 * «Повторить» без спиннера: упавший запрос сам не повторяется, и вечная
 * «загрузка» противоречила бы плашке ошибки над отчётом (состояние — по
 * selectCallingsSourceStatus, а не по isFetched: ошибка его не ставит).
 *
 * Свои названия показателей — только в выводе (рейтинги, CSV): состав и
 * выбор колонок объединённого отчёта — по исходным названиям.
 */
export const MergedReportBlock = ({
    wrapped = false,
}: {
    wrapped?: boolean;
}) => {
    const { report } = useReport();
    const { data: callingsReport } = useCallingStatistics();
    const callingsStatus = useAppSelector(selectCallingsSourceStatus);
    const mergedSelection = useAppSelector(state => state.mergedReport);
    const annotations = useTableConversionAnnotations('merged');
    const labelOf = useIndicatorLabeler();

    // Выбор — по исходным названиям, свои названия — после него
    const ratingDataset = labelRatingDataset(
        applyMergedSelection(
            buildMergedRatingDataset(report, callingsReport ?? []),
            mergedSelection,
        ),
        labelOf,
    );
    // Состав объединённого отчёта — сотрудники и из событий, и из звонков
    // (иначе сотрудник только со звонками выпадает из вкладок отделов/групп).
    const presentUserIds = [
        ...new Set([
            ...report.map(row => Number(row.user?.ID ?? row.id)),
            ...(callingsReport ?? []).map(callingRowUserId),
        ]),
    ];
    // Колонки планов слева от факта (настройка портала «Объединённый»;
    // undefined — выключены): после отбора «Колонок» план уходит с фактом.
    const planColumns = usePlanColumns('merged', presentUserIds);
    // План-аннотации: kpi + звонковые показатели (объединённая таблица);
    // у показателя с колонкой плана — только «⌖ %».
    const planAnnotations = usePlanAnnotations(
        ['kpi', 'calling'],
        presentUserIds,
        planColumns?.planCodes,
    );

    // Вид таблиц: закреплённые имя и шапка, группы колонок, личные шапка и заливка
    const tableView = useReportTableView();

    const renderSummary = () => (
        <>
            <ConversionTableSettings scope="merged" />
            <MergedReportTable
                report={report}
                callingsReport={callingsReport as ReportCallingData[]}
                annotations={annotations}
                planAnnotations={planAnnotations}
                withPlanColumns={planColumns?.applyToRows}
                withPlanTotals={planColumns?.applyToTotals}
                withTableView={tableView}
            />
            <ChartsGate>
                <div className="mt-3">
                    <MergedSingleActionChart
                        report={report}
                        callingsReport={callingsReport as ReportCallingData[]}
                    />
                </div>
            </ChartsGate>
        </>
    );

    // Секция merged — лёгкая таблица без своих фильтров.
    const renderSection = (userIds: Set<number>) => (
        <MergedSectionTable
            report={report.filter(row =>
                userIds.has(Number(row.user?.ID ?? row.id)),
            )}
            callingsReport={(callingsReport ?? []).filter(row =>
                userIds.has(callingRowUserId(row)),
            )}
            annotations={annotations}
            planAnnotations={planAnnotations}
            withPlanColumns={planColumns?.applyToRows}
            withPlanTotals={planColumns?.applyToTotals}
            withTableView={tableView}
        />
    );

    const renderRating =
        (entityLabel: string) =>
        (sections: Parameters<typeof RatingFooter>[0]['sections']) => (
            <RatingFooter
                dataset={ratingDataset}
                entityLabel={entityLabel}
                sections={sections}
            />
        );

    const tabs = (
        <ReportGroupTabs
            presentUserIds={presentUserIds}
            renderSummary={renderSummary}
            renderSection={renderSection}
            renderDepartmentsFooter={renderRating('отделы (объединённый)')}
            renderGroupsFooter={renderRating('группы (объединённый)')}
        />
    );

    const callingsNote =
        callingsStatus === 'ready' ? null : (
            <SourceStatusNote
                status={callingsStatus}
                pendingText={REPORT_BLOCKS_TEXT.callingsPending}
                failedText={REPORT_BLOCKS_TEXT.callingsFailed}
            />
        );

    if (!wrapped) {
        if (callingsNote) return callingsNote;
        // Отдельная вкладка «Объединённый» ждёт оба датасета.
        if (!report || !callingsReport) return null;
        return tabs;
    }

    return (
        <ReportBlockWrapper
            blockId="merged-report"
            title="Объединенный отчет KPI и звонков"
            onDownload={() => {
                if (report && callingsReport) {
                    const mergedData = getMergedReportsData(
                        getReportTableData(report),
                        getCallingStatisticsTableData(callingsReport),
                    );
                    exportTableToCSV(
                        labelTableData(mergedData, labelOf),
                        'merged-report.csv',
                    );
                }
            }}
        >
            {callingsNote ?? tabs}
        </ReportBlockWrapper>
    );
};
