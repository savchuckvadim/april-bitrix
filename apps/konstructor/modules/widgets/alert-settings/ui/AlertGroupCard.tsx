'use client';

import { MicroSegmented } from '@workspace/april-ui/fields';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { ALERT_LEVEL_OPTIONS, type AlertGroupView } from '../lib/alert-settings.util';
import { AlertSample } from './AlertSample';

export interface AlertGroupCardProps {
    group: AlertGroupView;
    onChange: (value: string) => void;
}

/** Строгость одной группы: переключатель, что он значит, и пример сообщения. */
export const AlertGroupCard = ({ group, onChange }: AlertGroupCardProps) => (
    <SectionCard title={group.title} description={group.description}>
        <div className="flex flex-col items-start gap-3">
            <MicroSegmented
                ariaLabel={`Строгость: ${group.title}`}
                value={group.value}
                options={ALERT_LEVEL_OPTIONS.map(option => ({ ...option }))}
                onChange={onChange}
            />
            <p className="text-xs text-muted-foreground">{group.note}</p>
            <AlertSample tone={group.tone} text={group.sample} />
        </div>
    </SectionCard>
);
