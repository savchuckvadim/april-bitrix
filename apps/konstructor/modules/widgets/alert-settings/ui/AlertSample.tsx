import { cn } from '@workspace/ui/lib/utils';
import type { AlertTone } from '@/modules/entities/composition';
import { ALERT_FILL_CLASS, AlertRadar } from '@/modules/shared/ui';

export interface AlertSampleProps {
    tone: AlertTone;
    text: string;
}

/** Пример сообщения: так его увидит сотрудник на шаге «Комплект» при выбранной строгости. */
export const AlertSample = ({ tone, text }: AlertSampleProps) => (
    <div
        className={cn(
            'flex min-h-8 items-center gap-3 rounded-md px-3 py-1.5 text-xs',
            tone === 'error' ? ALERT_FILL_CLASS : 'bg-warning/10 text-warning',
        )}
    >
        {tone === 'error' ? <AlertRadar className="ml-1" /> : null}
        {text}
    </div>
);
