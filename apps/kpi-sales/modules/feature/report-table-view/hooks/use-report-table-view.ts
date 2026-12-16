'use client';

import { createElement, useCallback, useMemo, type ReactNode } from 'react';
import type { RTableAction, RTableLayoutProps } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { TableViewDecorator } from '@/modules/shared/lib/table-decorators';
// Прямые пути к селекторам, не барели фич: те тянут слушатели и thunks.
import { selectIndicatorLabels } from '@/modules/feature/portal-view/model/portal-view.selectors';
import { REPORT_TABLE_HEADER_MODE } from '../consts/report-table-view.consts';
import { reportColumnHeaderContent } from '../lib/report-column-header.util';
import { customLabelKeys } from '../lib/report-custom-labels.util';
import { applyReportTableView } from '../lib/report-table-view.util';
import { selectReportTableView } from '../model/report-table-view.selectors';
import { ReportColumnHeaderLabel } from '../ui/ReportColumnHeaderLabel';

interface UseReportTableViewOptions {
    /**
     * Таблице нужны группы колонок (по умолчанию — да), если они включены
     * в виде таблиц. У таблицы звонков все колонки — одна группа, подпись
     * над ними ничего не даёт.
     */
    groups?: boolean;
}

/**
 * Вид таблиц отчёта для сущностей (декоратор параметром): закреплённые имя
 * и шапка, группы колонок, компактная шапка с короткими названиями или
 * иконками и заливка колонок — по личным настройкам сотрудника, а где он
 * не выбирал — по виду портала по умолчанию; свои
 * названия портала главнее коротких названий и подписей групп. Новый
 * декоратор — только когда поменялись настройки или свои названия.
 */
export const useReportTableView = ({
    groups = true,
}: UseReportTableViewOptions = {}): TableViewDecorator => {
    const settings = useAppSelector(selectReportTableView);
    const labels = useAppSelector(selectIndicatorLabels);
    const customKeys = useMemo(() => customLabelKeys(labels), [labels]);

    const renderColumnHeader = useMemo<
        RTableLayoutProps['renderColumnHeader']
    >(() => {
        if (settings.headerMode === REPORT_TABLE_HEADER_MODE.full)
            return undefined;
        // Именованная функция: это не компонент, а содержимое шапки колонки.
        function columnHeader(action: RTableAction): ReactNode {
            const content = reportColumnHeaderContent(
                action,
                settings,
                customKeys,
            );
            return content
                ? createElement(ReportColumnHeaderLabel, content)
                : action.name;
        }
        return columnHeader;
    }, [settings, customKeys]);

    return useCallback(
        rows => {
            const view = applyReportTableView(rows, settings, {
                groups,
                customKeys,
            });
            return renderColumnHeader
                ? { ...view, layout: { ...view.layout, renderColumnHeader } }
                : view;
        },
        [settings, groups, customKeys, renderColumnHeader],
    );
};
