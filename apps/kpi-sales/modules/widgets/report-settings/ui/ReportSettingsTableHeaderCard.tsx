'use client';

import { ChoiceChips, SectionCard } from '@workspace/april-ui';
import {
    REPORT_TABLE_HEADER_MODES,
    REPORT_TABLE_HEADER_MODE_LABELS,
    type ReportTableHeaderMode,
} from '@/modules/feature/report-table-view';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';

const T = MY_TABLE_TEXT.header;

const OPTIONS = REPORT_TABLE_HEADER_MODES.map(mode => ({
    value: mode,
    label: REPORT_TABLE_HEADER_MODE_LABELS[mode],
}));

interface ReportSettingsTableHeaderCardProps {
    mode: ReportTableHeaderMode;
    onChange: (mode: ReportTableHeaderMode) => void;
}

/** «Шапка таблиц»: полные названия (как раньше), короткие или иконки. */
export const ReportSettingsTableHeaderCard = ({
    mode,
    onChange,
}: ReportSettingsTableHeaderCardProps) => (
    <SectionCard title={T.title} density="compact">
        <ChoiceChips
            options={OPTIONS}
            value={mode}
            onChange={value => {
                const next = REPORT_TABLE_HEADER_MODES.find(
                    item => item === value,
                );
                if (next) onChange(next);
            }}
            ariaLabel={T.choiceLabel}
        />
        <p className="text-xs text-muted-foreground">{T.note}</p>
    </SectionCard>
);
