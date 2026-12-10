'use client';

import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { ReportSettingsFlagCard } from './ReportSettingsFlagCard';

interface ReportSettingsDecisionCallsCardProps {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}

/**
 * «Звонки по решению»: один переключатель на портал — показывать ли звонки
 * по решению отдельными колонками «в т. ч.». В «Звонке», «Плане» и
 * «Результативных» они остаются. Выключено — бэк колонки не считает и не
 * отдаёт, в списке названий и колонках планов их нет.
 */
export const ReportSettingsDecisionCallsCard = ({
    enabled,
    onChange,
}: ReportSettingsDecisionCallsCardProps) => (
    <ReportSettingsFlagCard
        id="report-settings-decision-calls"
        text={REPORT_SETTINGS_TEXT.decisionCalls}
        enabled={enabled}
        onChange={onChange}
    />
);
