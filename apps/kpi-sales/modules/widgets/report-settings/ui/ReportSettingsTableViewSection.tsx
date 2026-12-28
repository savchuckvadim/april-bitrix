'use client';

import type { ReactNode } from 'react';
import { SectionCard } from '@workspace/april-ui';
import type { ReportTableHeaderMode } from '@/modules/feature/report-table-view';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { TABLE_VIEW_TEXT } from '../consts/report-settings-table-view.texts';
import type { ReportSettingsTableViewForm } from '../lib/report-settings-table-view';
import { ReportSettingsSectionHead } from './ReportSettingsSectionHead';
import { ReportSettingsTableViewControls } from './ReportSettingsTableViewControls';

const SECTION = REPORT_SETTINGS_TEXT.sections.tableView;
const T = TABLE_VIEW_TEXT.portal;

interface ReportSettingsTableViewSectionProps {
    form: ReportSettingsTableViewForm;
    onModeChange: (mode: ReportTableHeaderMode) => void;
    onGroupsChange: (groups: boolean) => void;
    /** Карточка «Колонки по умолчанию». */
    children?: ReactNode;
}

/**
 * Раздел «Вид таблиц портала» (только суперпользователь): шапка и группы
 * колонок по умолчанию для тех, кто не выбирал свой вид в «Моей таблице»,
 * и колонки по умолчанию для тех, кто не выбирал их в фильтре.
 * Сохраняется вместе с остальными настройками кнопкой «Сохранить».
 */
export const ReportSettingsTableViewSection = ({
    form,
    onModeChange,
    onGroupsChange,
    children,
}: ReportSettingsTableViewSectionProps) => (
    <div className="space-y-4">
        <ReportSettingsSectionHead
            title={SECTION.title}
            description={SECTION.description}
        />
        <div className="max-w-3xl space-y-4">
            <SectionCard title={T.title} density="compact">
                <ReportSettingsTableViewControls
                    idPrefix="report-settings-portal-table"
                    mode={form.tableHeaderMode}
                    groups={form.tableGroups}
                    onModeChange={onModeChange}
                    onGroupsChange={onGroupsChange}
                />
                <p className="text-xs text-muted-foreground">{T.note}</p>
            </SectionCard>
            {children}
        </div>
    </div>
);
