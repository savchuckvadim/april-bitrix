'use client';

import { cn } from '@workspace/ui/lib/utils';
import { useDealSendStatus } from '../hooks/use-deal-send-status';
import { DealSendWarnings } from './DealSendWarnings';

export interface DealSendStatusProps {
    className?: string;
}

/**
 * Как идёт отправка сделки: долгое создание, текст ошибки и попап «не записано»
 * с адресом правки. Стоит рядом с кнопкой, которая отправляет сделку: у «Создать»
 * в итоге и у «Далее», которое само сохраняет сделку.
 */
export const DealSendStatus = ({ className }: DealSendStatusProps) => {
    const deal = useDealSendStatus();

    return (
        <div className={cn('flex flex-col gap-1', className)}>
            {deal.notice ? (
                <span role="status" className="text-xs text-muted-foreground">
                    {deal.notice}
                </span>
            ) : null}
            {deal.error ? <span className="text-xs text-destructive">{deal.error}</span> : null}
            <DealSendWarnings warnings={deal.warnings} />
        </div>
    );
};
