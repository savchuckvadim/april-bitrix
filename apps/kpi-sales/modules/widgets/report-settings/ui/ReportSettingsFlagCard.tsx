'use client';

import { SectionCard } from '@workspace/april-ui';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

/** Тексты карточки-переключателя: заголовок, подпись и пояснения. */
export interface ReportSettingsFlagCardText {
    title: string;
    switchLabel: string;
    note: string;
    columns: string;
}

interface ReportSettingsFlagCardProps {
    id: string;
    text: ReportSettingsFlagCardText;
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}

/**
 * Карточка одного переключателя портала с двумя строками пояснения: что
 * считается и где появятся колонки. Общая для «К исполнению» и звонков по
 * решению.
 */
export const ReportSettingsFlagCard = ({
    id,
    text,
    enabled,
    onChange,
}: ReportSettingsFlagCardProps) => (
    <SectionCard title={text.title} density="compact">
        <ReportSettingsSwitchRow
            id={id}
            label={text.switchLabel}
            checked={enabled}
            onChange={onChange}
        />
        <p className="text-xs text-muted-foreground">{text.note}</p>
        <p className="text-xs text-muted-foreground">{text.columns}</p>
    </SectionCard>
);
