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
import { useMergedAirtimeColumn } from '@/modules/feature/merged-kpi-calling-report/hooks/use-merged-airtime.hook';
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
import type { PlanFactSource } from '@/modules/feature/plans/model';
import { useReportTableView } from '@/modules/feature/report-table-view';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { ChartsGate, labelTableData } from '@/modules/shared';
import { useJoinedTableColumns } from '@/modules/shared/lib/hooks/use-joined-table-columns';
// Прямые пути до селекторов и правила готовности, не барель фичи.
import {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from '@/modules/feature/report-flow/model/report-source-status.selectors';
import { combineReportSourceStatuses } from '@/modules/feature/report-flow/lib/report-source-status.util';
// Прямой путь (не барель фичи): нужен один хук.
import { useCsvDownloadReady } from '@/modules/feature/download/model/use-csv-download-ready';
import { useReportBlockView } from '../../hooks/use-report-block-view';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { RatingFooter } from './RatingFooter';
import { ReportBlockState } from './ReportBlockState';

/** Чьи планы подписаны под фактом (константа: новый массив пересчитывал бы их). */
const MERGED_PLAN_SOURCES: PlanFactSource[] = ['kpi', 'calling', 'airtime'];

/**
 * Объединённый отчёт KPI + звонки: вкладки разбивки с рейтингами
 * (датасет дополнительно режется выбором показателей таблицы из
 * mergedReport-слайса). wrapped — в сворачиваемом блоке с CSV-экспортом.
 *
 * Пока события или статистика звонков загружаются, объединять не с чем —
 * вместо пустого блока «считаем…» того источника, которого ждём (половинный
 * расчёт не показывается), при долгом расчёте — подсказка. Не загрузились —
 * короткий текст про «Повторить» без спиннера: упавший запрос сам не
 * повторяется, и вечная «загрузка» противоречила бы плашке ошибки над
 * отчётом (состояние — по селекторам готовности, а не по isFetched: ошибка
 * его не ставит). Оба пусты — «нет данных».
 *
 * Свои названия показателей — только в выводе (рейтинги, CSV): состав и
 * выбор колонок объединённого отчёта — по исходным названиям. Колонок
 * событий, которые ещё считаются (предварительные цифры), здесь нет до
 * итога: useReport отдаёт строки без них — нулём они не показываются.
 * CSV — по правилу Excel: пока события или звонки не окончательные
 * (предварительные, снимок прошлого раза, считаются), кнопка неактивна.
 */
export const MergedReportBlock = ({
    wrapped = false,
}: {
    wrapped?: boolean;
}) => {
    const { report } = useReport();
    const { data: callingsReport } = useCallingStatistics();
    const isCsvReady = useCsvDownloadReady('events', 'callings');
    const eventsStatus = useAppSelector(selectEventsSourceStatus);
    const callingsStatus = useAppSelector(selectCallingsSourceStatus);
    const { view, isLongWait } = useReportBlockView(
        combineReportSourceStatuses([eventsStatus, callingsStatus]),
        report.length > 0 || (callingsReport?.length ?? 0) > 0,
    );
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
    // Эфирное время после звонков (настройка портала; undefined —
    // выключено). Встаёт раньше планов: его план — слева от него.
    const airtime = useMergedAirtimeColumn();
    const extraColumns = useJoinedTableColumns(airtime, planColumns);
    // План-аннотации: kpi + звонковые показатели (объединённая таблица) и
    // эфирное время; у показателя с колонкой плана — только «⌖ %».
    const planAnnotations = usePlanAnnotations(
        MERGED_PLAN_SOURCES,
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
                withPlanColumns={extraColumns?.applyToRows}
                withPlanTotals={extraColumns?.applyToTotals}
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
            withPlanColumns={extraColumns?.applyToRows}
            withPlanTotals={extraColumns?.applyToTotals}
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

    // Ждём или не дождались — того источника, который не готов (события
    // первыми: без них объединять нечего).
    const content =
        view === 'data' ? (
            <ReportGroupTabs
                presentUserIds={presentUserIds}
                renderSummary={renderSummary}
                renderSection={renderSection}
                renderDepartmentsFooter={renderRating('отделы (объединённый)')}
                renderGroupsFooter={renderRating('группы (объединённый)')}
            />
        ) : (
            <ReportBlockState
                view={view}
                pendingText={
                    eventsStatus === 'pending'
                        ? REPORT_BLOCKS_TEXT.eventsPending
                        : REPORT_BLOCKS_TEXT.callingsPending
                }
                failedText={
                    eventsStatus === 'failed'
                        ? REPORT_BLOCKS_TEXT.eventsFailed
                        : REPORT_BLOCKS_TEXT.callingsFailed
                }
                isLongWait={isLongWait}
            />
        );

    if (!wrapped) return content;

    return (
        <ReportBlockWrapper
            blockId="merged-report"
            title="Объединенный отчет KPI и звонков"
            downloadDisabled={!isCsvReady}
            onDownload={() => {
                if (report && callingsReport) {
                    const mergedData = getMergedReportsData(
                        getReportTableData(report),
                        getCallingStatisticsTableData(callingsReport),
                    );
                    const csvData = labelTableData(mergedData, labelOf);
                    exportTableToCSV(
                        airtime
                            ? { ...csvData, data: airtime.applyToCsv(csvData.data) }
                            : csvData,
                        'merged-report.csv',
                    );
                }
            }}
        >
            {content}
        </ReportBlockWrapper>
    );
};
