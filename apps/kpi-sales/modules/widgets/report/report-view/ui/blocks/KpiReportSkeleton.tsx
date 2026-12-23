'use client';
import { useMemo } from 'react';
import { RTable } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useIndicatorLabeler } from '@/modules/feature/portal-view';
import {
    buildReportSkeletonRows,
    skeletonColumnsOf,
} from '../../lib/report-skeleton.util';

/**
 * Каркас таблицы событий, пока цифр нет: сотрудники из структуры (те же,
 * что ушли в запрос) и прочерки «—», а не нули. Колонки — показатели
 * прошлого ответа, при первом открытии — одна общая. Имена не ведут на
 * страницу сотрудника: его цифр ещё нет.
 */
export const KpiReportSkeleton = () => {
    const selected = useAppSelector(state => state.department.current);
    const visible = useAppSelector(state => state.department.items);
    const actions = useAppSelector(state => state.report.actions.current);
    const labelOf = useIndicatorLabeler();

    const rows = useMemo(
        () =>
            buildReportSkeletonRows(
                selected.length ? selected : visible,
                skeletonColumnsOf(actions, labelOf),
            ),
        [selected, visible, actions, labelOf],
    );

    if (!rows.length) return null;
    return (
        <RTable
            code="report-skeleton"
            firstCellName="Менеджер"
            data={rows}
            withLink={false}
        />
    );
};
