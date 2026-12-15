'use client';

import { createElement, useCallback, useMemo, type ReactNode } from 'react';
import type { RTableAction, RTableLayoutProps } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { TableViewDecorator } from '@/modules/shared/lib/table-decorators';
// Прямой путь к селектору, не барель ui-settings: тот тянет слушатели синка.
import { selectReportTableView } from '@/modules/feature/ui-settings/model/ui-settings.selectors';
import { REPORT_TABLE_HEADER_MODE } from '../consts/report-table-view.consts';
import { reportColumnHeaderContent } from '../lib/report-column-header.util';
import { applyReportTableView } from '../lib/report-table-view.util';
import { ReportColumnHeaderLabel } from '../ui/ReportColumnHeaderLabel';

interface UseReportTableViewOptions {
    /**
     * Двухуровневая шапка с группами колонок (по умолчанию — да). У таблицы
     * звонков все колонки — одна группа, подпись над ними ничего не даёт.
     */
    groups?: boolean;
}

/**
 * Вид таблиц отчёта для сущностей (декоратор параметром): закреплённые имя
 * и шапка, группы колонок, компактная шапка с короткими названиями или
 * иконками и заливка колонок — по личным настройкам сотрудника. Новый
 * декоратор — только когда поменялись настройки.
 */
export const useReportTableView = ({
    groups = true,
}: UseReportTableViewOptions = {}): TableViewDecorator => {
    const settings = useAppSelector(selectReportTableView);

    const renderColumnHeader = useMemo<
        RTableLayoutProps['renderColumnHeader']
    >(() => {
        if (settings.headerMode === REPORT_TABLE_HEADER_MODE.full)
            return undefined;
        // Именованная функция: это не компонент, а содержимое шапки колонки.
        function columnHeader(action: RTableAction): ReactNode {
            const content = reportColumnHeaderContent(action, settings);
            return content
                ? createElement(ReportColumnHeaderLabel, content)
                : action.name;
        }
        return columnHeader;
    }, [settings]);

    return useCallback(
        rows => {
            const view = applyReportTableView(rows, settings, { groups });
            return renderColumnHeader
                ? { ...view, layout: { ...view.layout, renderColumnHeader } }
                : view;
        },
        [settings, groups, renderColumnHeader],
    );
};
