'use client';

import { SectionCard } from '@workspace/april-ui';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

const T = REPORT_SETTINGS_TEXT.due;

interface ReportSettingsDueCardProps {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}

/**
 * «Показатели „К исполнению“»: один переключатель на портал — считать ли и
 * показывать ли в таблице событий, сколько дел назначено на день по дате
 * следующей коммуникации (каждое дело с планом или переносом, переносы —
 * отдельные дела). Выключено — бэк колонки не считает и не отдаёт, в списке
 * названий их нет.
 */
export const ReportSettingsDueCard = ({ enabled, onChange }: ReportSettingsDueCardProps) => (
    <SectionCard title={T.title} density="compact">
        <ReportSettingsSwitchRow
            id="report-settings-due-enabled"
            label={T.switchLabel}
            checked={enabled}
            onChange={onChange}
        />
        <p className="text-xs text-muted-foreground">{T.note}</p>
        <p className="text-xs text-muted-foreground">{T.columns}</p>
    </SectionCard>
);
