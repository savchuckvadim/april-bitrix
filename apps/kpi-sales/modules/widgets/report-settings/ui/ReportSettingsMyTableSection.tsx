'use client';

import { useMemo } from 'react';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import {
    useIndicatorLabeler,
    usePortalView,
} from '@/modules/feature/portal-view';
import {
    REPORT_TABLE_HEADER_MODE,
    useReportTableSettings,
} from '@/modules/feature/report-table-view';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';
import {
    myTableGroupViews,
    portalShowsPlanColumns,
} from '../lib/report-settings-my-table';
import { ReportSettingsColumnFillCard } from './ReportSettingsColumnFillCard';
import { ReportSettingsColumnIconsCard } from './ReportSettingsColumnIconsCard';
import { ReportSettingsSectionHead } from './ReportSettingsSectionHead';
import { ReportSettingsTableHeaderCard } from './ReportSettingsTableHeaderCard';

const T = REPORT_SETTINGS_TEXT.sections.myTable;

interface ReportSettingsMyTableSectionProps {
    /** Каталог показателей портала (события, звонки, колонки планов). */
    indicators: readonly PortalViewIndicator[];
    /** Пометка, что остальные разделы — у руководителя (страница без них). */
    editorsOnlyNote?: boolean;
}

/**
 * Раздел «Моя таблица» — личные настройки сотрудника: вид шапки таблиц и
 * группы колонок (пока не выбрал — как у портала), иконки показателей и
 * заливка колонок. В отличие от остальных разделов
 * не ждёт «Сохранить»: каждое изменение сразу уходит в настройки
 * пользователя и видно только ему.
 */
export const ReportSettingsMyTableSection = ({
    indicators,
    editorsOnlyNote = false,
}: ReportSettingsMyTableSectionProps) => {
    const {
        settings,
        portal,
        ownView,
        setHeaderMode,
        setGroups,
        resetToPortal,
        setColumnIcon,
        setColumnFilled,
    } = useReportTableSettings();
    const labelOf = useIndicatorLabeler();
    const withPlans = portalShowsPlanColumns(usePortalView().view);
    const groups = useMemo(
        () => myTableGroupViews(indicators, settings, labelOf, withPlans),
        [indicators, settings, labelOf, withPlans],
    );

    return (
        <div className="space-y-4">
            <ReportSettingsSectionHead
                title={T.title}
                description={T.description}
            />
            <p className="text-xs text-muted-foreground">
                {MY_TABLE_TEXT.personalNote}
            </p>
            {editorsOnlyNote && (
                <p className="text-xs text-muted-foreground">
                    {MY_TABLE_TEXT.editorsOnly}
                </p>
            )}
            <ReportSettingsTableHeaderCard
                mode={settings.headerMode}
                groups={settings.groups}
                portal={portal}
                ownView={ownView}
                onModeChange={setHeaderMode}
                onGroupsChange={setGroups}
                onReset={resetToPortal}
            />
            <div className="grid items-start gap-4 lg:grid-cols-2">
                <ReportSettingsColumnIconsCard
                    groups={groups}
                    iconsShown={
                        settings.headerMode === REPORT_TABLE_HEADER_MODE.icons
                    }
                    onChange={setColumnIcon}
                />
                <ReportSettingsColumnFillCard
                    groups={groups}
                    onChange={setColumnFilled}
                />
            </div>
        </div>
    );
};
