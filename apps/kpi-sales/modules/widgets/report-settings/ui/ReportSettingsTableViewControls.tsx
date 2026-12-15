'use client';

import { ChoiceChips } from '@workspace/april-ui';
import {
    REPORT_TABLE_HEADER_MODES,
    REPORT_TABLE_HEADER_MODE_LABELS,
    isReportTableHeaderMode,
    type ReportTableHeaderMode,
} from '@/modules/feature/report-table-view';
import { TABLE_VIEW_TEXT as T } from '../consts/report-settings-table-view.texts';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

const OPTIONS = REPORT_TABLE_HEADER_MODES.map(mode => ({
    value: mode,
    label: REPORT_TABLE_HEADER_MODE_LABELS[mode],
}));

interface ReportSettingsTableViewControlsProps {
    /** Приставка id переключателя: на странице два набора (свой и портала). */
    idPrefix: string;
    mode: ReportTableHeaderMode;
    groups: boolean;
    onModeChange: (mode: ReportTableHeaderMode) => void;
    onGroupsChange: (groups: boolean) => void;
}

/**
 * Вид таблиц: шапка (полные, короткие названия или иконки) и переключатель
 * «Группы колонок». Общий для «Моей таблицы» и вида портала по умолчанию.
 */
export const ReportSettingsTableViewControls = ({
    idPrefix,
    mode,
    groups,
    onModeChange,
    onGroupsChange,
}: ReportSettingsTableViewControlsProps) => (
    <div className="space-y-2">
        <ChoiceChips
            options={OPTIONS}
            value={mode}
            onChange={value => {
                if (isReportTableHeaderMode(value)) onModeChange(value);
            }}
            ariaLabel={T.headerChoiceLabel}
        />
        <ReportSettingsSwitchRow
            id={`${idPrefix}-groups`}
            label={T.groupsLabel}
            checked={groups}
            onChange={onGroupsChange}
        />
        <p className="text-xs text-muted-foreground">{T.groupsNote}</p>
    </div>
);
