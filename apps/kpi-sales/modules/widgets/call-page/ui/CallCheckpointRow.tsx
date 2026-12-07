'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { cn } from '@workspace/ui/lib/utils';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import { checkpointBadge } from '../lib/call-page-cards';
import { checkpointQuoteCaption } from '../lib/call-quote-caption';
import { checkpointReviewTarget } from '../lib/call-review-targets';
import {
    CALL_REVIEW_MARKED_CLASS,
    useCallReviewMarked,
} from '../model/call-review-marks.context';
import { CallQuote } from './CallQuote';
import { CallShowInTextButton } from './CallShowInTextButton';
import { CallReviewMarkButton } from './review/CallReviewMarkButton';

interface CallCheckpointRowProps {
    checkpoint: CallPageCheckpointDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Пункт методики: статус, название, цитата. Цвет статуса — по окраске с
 * сервера, а без неё — по статусу (checkpointBadge). У пропущенного пункта
 * цитата подписана «Ближайшее место в разговоре:». В режиме руководителя —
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
            <CallQuote
                quote={checkpoint.quote}
                caption={checkpointQuoteCaption(checkpoint)}
            />
            <CallShowInTextButton
                highlightId={checkpoint.highlightId}
                onOpen={onOpenHighlight}
            />
        </li>
    );
};
