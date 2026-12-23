'use client';
import {
    ReportBlockWrapper,
    exportTableToCSV,
} from '@/modules/entities/report';
import {
    CallingStatistics,
    CallingTable,
    getCallingStatisticsTableData,
    useCallingStatistics,
} from '@/modules/entities/calling-statistics';
import { ReportGroupTabs } from '@/modules/feature/report-tabs';
import {
    buildCallingRatingDataset,
    callingRowUserId,
    labelRatingDataset,
} from '@/modules/feature/report-rating';
import { useIndicatorLabeler } from '@/modules/feature/portal-view';
import { labelTableData, SourceStatusNote } from '@/modules/shared';
import { useLongWait } from '@/modules/shared/lib/hooks/use-long-wait';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь до селектора, не барель фичи.
import { selectCallingsSourceStatus } from '@/modules/feature/report-flow/model/report-source-status.selectors';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { REPORT_LONG_WAIT_MS } from '../../lib/report-blocks.consts';
import { ConversionTableSettings } from '@/modules/feature/report-conversions/ui/ConversionTableSettings';
import { useTableConversionAnnotations } from '@/modules/feature/report-conversions/hooks/use-conversions.hook';
import { usePlanAnnotations, usePlanColumns } from '@/modules/feature/plans';
import { useReportTableView } from '@/modules/feature/report-table-view';
import { RatingFooter } from './RatingFooter';

/**
 * Статистика фактических звонков: вкладки разбивки с рейтингами.
 * wrapped — в сворачиваемом блоке с CSV-экспортом (режим «Все отчеты»).
 * Свои названия бакетов — в таблице, графике, рейтингах и CSV.
 *
 * Пока статистики нет (selectCallingsSourceStatus): грузится — спиннер
 * (долго — с подсказкой «ещё считается»), не загрузилась — текст про
 * «Повторить» над отчётом, а не пустой блок.
 */
export const CallingsReportBlock = ({
    wrapped = false,
}: {
    wrapped?: boolean;
}) => {
    const { isLoading, data: callingsReport } = useCallingStatistics();
    const callingsStatus = useAppSelector(selectCallingsSourceStatus);
    const isLongWait = useLongWait(
        callingsStatus === 'pending',
        REPORT_LONG_WAIT_MS,
    );
    const annotations = useTableConversionAnnotations('callings');
    const labelOf = useIndicatorLabeler();
    const ratingDataset = labelRatingDataset(
        buildCallingRatingDataset(callingsReport ?? []),
        labelOf,
    );
    // У звонков id лежит в user.ID (callingRowUserId), не в userId!
    const presentUserIds = (callingsReport ?? []).map(callingRowUserId);
    // Колонки планов слева от бакета (настройка портала «Звонки»;
    // undefined — выключены).
    const planColumns = usePlanColumns('callings', presentUserIds);
    // План-аннотации по звонковым показателям (бакеты >30с/>60с); у
    // показателя с колонкой плана — только «⌖ %».
    const planAnnotations = usePlanAnnotations(
        ['calling'],
        presentUserIds,
        planColumns?.planCodes,
    );

    // Вид таблицы: закреплённые имя и шапка, личные шапка и заливка. Все
    // колонки — бакеты звонков, подпись группы над ними ничего не добавляет.
    const tableView = useReportTableView({ groups: false });

    const renderSummary = () => (
        <>
            <ConversionTableSettings scope="callings" />
            <CallingStatistics
                callingsReport={callingsReport}
                isLoading={isLoading}
                annotations={annotations}
                planAnnotations={planAnnotations}
                labelOf={labelOf}
                withPlanColumns={planColumns?.applyToRows}
                withTableView={tableView}
            />
        </>
    );

    // Секция звонков — только таблица (дашборд остаётся в «Сводном»).
    const renderSection = (userIds: Set<number>) => {
        const sectionCallings = (callingsReport ?? []).filter(row =>
            userIds.has(callingRowUserId(row)),
        );
        if (!sectionCallings.length) {
            return (
                <div className="py-2 text-sm text-muted-foreground">
                    Нет данных за период
                </div>
            );
        }
        return (
            <CallingTable
                data={sectionCallings}
                annotations={annotations}
                planAnnotations={planAnnotations}
                labelOf={labelOf}
                withPlanColumns={planColumns?.applyToRows}
                withTableView={tableView}
            />
        );
    };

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
            renderDepartmentsFooter={renderRating('отделы (звонки)')}
            renderGroupsFooter={renderRating('группы (звонки)')}
        />
    );

    const callingsNote =
        callingsStatus === 'ready' ? null : (
            <SourceStatusNote
                status={callingsStatus}
                pendingText={REPORT_BLOCKS_TEXT.callingsPending}
                failedText={REPORT_BLOCKS_TEXT.callingsFailed}
                pendingHint={
                    isLongWait ? REPORT_BLOCKS_TEXT.longWait : undefined
                }
            />
        );

    if (!wrapped) return callingsNote ?? tabs;

    return (
        <ReportBlockWrapper
            blockId="calling-statistics"
            title="Статистика фактических звонков"
            onDownload={() => {
                if (callingsReport && callingsReport.length > 0) {
                    exportTableToCSV(
                        labelTableData(
                            getCallingStatisticsTableData(callingsReport),
                            labelOf,
                        ),
                        'calling-statistics.csv',
                    );
                }
            }}
        >
            {callingsNote ?? tabs}
        </ReportBlockWrapper>
    );
};
