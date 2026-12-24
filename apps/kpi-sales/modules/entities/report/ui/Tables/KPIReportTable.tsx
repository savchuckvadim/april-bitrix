import React from 'react';
import { Filter, ReportData } from '../../model/types/report/report-type';
import { getReportTableData } from '../../lib/ui-util';
import {
    appendPendingCells,
    type ReportPendingCellView,
} from '../../lib/report-pending.util';
// import { RTable } from '@/modules/shared';
import { RTable, RTableAnnotation } from '@workspace/april-ui';
import { useAppSelector, selectIsPublic } from '@/modules/app';
import {
    defaultIndicatorLabeler,
    labelTableData,
    type IndicatorLabeler,
} from '@/modules/shared/lib/indicator-labels';
import type {
    TableRowsDecorator,
    TableViewDecorator,
} from '@/modules/shared/lib/table-decorators';

interface KPIReportTableProps {
    report: ReportData[];
    /**
     * Колонки, которые ещё считаются (предварительные цифры): в конце строк
     * ячейки «…» вместо числа. Нет — таблица как раньше.
     */
    pendingColumns?: readonly Filter[];
    /**
     * Вид ячеек этих колонок: по умолчанию «…» (итог ждём); итог не пришёл —
     * «—» с подсказкой про «Повторить» (useReport().pendingCell).
     */
    pendingCell?: ReportPendingCellView;
    /** Аннотации ячеек (например, % конверсий) — `${userId}:${innerCode}`. */
    annotations?: Map<string, RTableAnnotation>;
    /** План-аннотации («⌖ план · %») — отдельная подстрока. */
    planAnnotations?: Map<string, RTableAnnotation>;
    /** Выводимые названия показателей; по умолчанию — исходные без лишних пробелов. */
    labelOf?: IndicatorLabeler;
    /** Дополнение строк колонками (колонки планов слева от факта); нет — как есть. */
    withPlanColumns?: TableRowsDecorator;
    /** Вид таблицы (закрепления, группы колонок, шапка, заливка); нет — как раньше. */
    withTableView?: TableViewDecorator;
}

const KPIReportTable: React.FC<KPIReportTableProps> = ({
    report,
    pendingColumns = [],
    pendingCell,
    annotations,
    planAnnotations,
    labelOf = defaultIndicatorLabeler,
    withPlanColumns,
    withTableView,
}) => {
    // Публичный снимок: имена не ведут ссылками на user-report.
    const isPublic = useAppSelector(selectIsPublic);
    if (!report || !report.length || !report[0]?.kpi) {
        return <div>Нет данных для отображения</div>;
    }
    // Ещё не посчитанные колонки («…»), свои названия, затем колонки планов
    // (их подписи — свои)
    const tableData = labelTableData(
        appendPendingCells(
            getReportTableData(report),
            pendingColumns,
            pendingCell,
        ),
        labelOf,
    );
    const rows = withPlanColumns ? withPlanColumns(tableData.data) : tableData.data;
    // Вид — последним шагом: группы и заливка видят и колонки планов
    const view = withTableView?.(rows);

    return (
        <RTable
            code={tableData.code}
            firstCellName={tableData.firstCellName}
            data={view?.rows ?? rows}
            withLink={!isPublic}
            annotations={annotations}
            planAnnotations={planAnnotations}
            {...view?.layout}
        />
    );
};

export default KPIReportTable;
