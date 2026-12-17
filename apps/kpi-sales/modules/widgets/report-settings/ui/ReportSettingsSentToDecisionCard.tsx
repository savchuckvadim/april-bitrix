'use client';

import { TAG_INDICATORS_TEXT } from '../consts/report-settings-tag-indicators.texts';
import { ReportSettingsFlagCard } from './ReportSettingsFlagCard';

interface ReportSettingsSentToDecisionCardProps {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}

/**
 * «На решение»: один переключатель на портал — колонка «На решение» в
 * конце таблицы событий и плановый показатель к ней. Выключено — бэк
 * колонку не считает и не отдаёт.
 */
export const ReportSettingsSentToDecisionCard = ({
    enabled,
    onChange,
}: ReportSettingsSentToDecisionCardProps) => (
    <ReportSettingsFlagCard
        id="report-settings-sent-to-decision"
        text={TAG_INDICATORS_TEXT.sentToDecision}
        enabled={enabled}
        onChange={onChange}
    />
);
