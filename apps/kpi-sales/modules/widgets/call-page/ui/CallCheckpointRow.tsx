'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { cn } from '@workspace/ui/lib/utils';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import { checkpointBadge } from '../lib/call-page-cards';
import { checkpointReviewTarget } from '../lib/call-review-targets';
import {
    CALL_REVIEW_MARKED_CLASS,
    useCallReviewMarked,
} from '../model/call-review-marks.context';
import { CallShowInTextButton } from './CallShowInTextButton';
import { CallReviewMarkButton } from './review/CallReviewMarkButton';

interface CallCheckpointRowProps {
    checkpoint: CallPageCheckpointDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Пункт методики: статус, название, цитата. Цвет статуса — по окраске с
 * сервера, а без неё — по статусу (checkpointBadge). В режиме руководителя —
 * «Не так»; отмеченный пункт подсвечен.
 */
export const CallCheckpointRow = ({
    checkpoint,
    onOpenHighlight,
}: CallCheckpointRowProps) => {
    const target = checkpointReviewTarget(checkpoint);
    const marked = useCallReviewMarked(target);
    const badge = checkpointBadge(checkpoint);

    return (
        <li className={cn('space-y-1', marked && CALL_REVIEW_MARKED_CLASS)}>
            <div className="flex flex-wrap items-center gap-2">
                {badge.title && (
                    <ToneBadge size="sm" variant="soft" tone={badge.tone}>
                        {badge.title}
                    </ToneBadge>
                )}
                <span>{checkpoint.title}</span>
                {checkpoint.mandatory && (
                    <span className="text-xs text-muted-foreground">
                        обязательный
                    </span>
                )}
                <span className="ml-auto">
                    <CallReviewMarkButton target={target} />
                </span>
            </div>
            {checkpoint.quote && (
                <p className="text-muted-foreground">«{checkpoint.quote}»</p>
            )}
            <CallShowInTextButton
                highlightId={checkpoint.highlightId}
                onOpen={onOpenHighlight}
            />
        </li>
    );
};
