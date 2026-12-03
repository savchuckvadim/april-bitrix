'use client';

import type { CallPageGoalCauseDto } from '@/modules/entities/call-page';
import { CallShowInTextButton } from '../CallShowInTextButton';

interface CallGoalCauseRowProps {
    cause: CallPageGoalCauseDto;
    /** Первопричина — первая в списке, выделена жирным и толстой кромкой. */
    root: boolean;
    onOpenHighlight: (id: string | null) => void;
}

/** Причина главного прокола: что произошло, цитата, переход к месту в разговоре. */
export const CallGoalCauseRow = ({ cause, root, onOpenHighlight }: CallGoalCauseRowProps) => (
    <li
        className={
            root
                ? 'space-y-1 border-l-4 border-destructive pl-3'
                : 'space-y-1 border-l-2 border-border pl-3'
        }
    >
        <p className={root ? 'break-words font-semibold' : 'break-words'}>{cause.text}</p>
        {cause.quote && (
            <p className="break-words text-muted-foreground">«{cause.quote}»</p>
        )}
        <CallShowInTextButton highlightId={cause.highlightId} onOpen={onOpenHighlight} />
    </li>
);
