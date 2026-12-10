'use client';

import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { ReportSettingsFlagCard } from './ReportSettingsFlagCard';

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
    <ReportSettingsFlagCard
        id="report-settings-due-enabled"
        text={REPORT_SETTINGS_TEXT.due}
        enabled={enabled}
        onChange={onChange}
    />
);
