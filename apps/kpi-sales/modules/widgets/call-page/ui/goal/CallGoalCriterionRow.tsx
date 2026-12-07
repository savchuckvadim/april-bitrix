'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { TONE_SOFT } from '@workspace/april-ui/tones';
import type { CallPageGoalCriterionDto } from '@/modules/entities/call-page';
import { goalCriterionMark } from '../../lib/call-goal';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { criterionQuoteCaption } from '../../lib/call-quote-caption';
import { CallQuote } from '../CallQuote';
import { CallShowInTextButton } from '../CallShowInTextButton';

const T = CALL_GOAL_LAYOUT_TEXT.goal;

interface CallGoalCriterionRowProps {
    criterion: CallPageGoalCriterionDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Критерий уровня цели: отметка (✓ выполнен, ✕ не выполнен, ? не
 * определить), название, цитата (у невыполненного — с подписью «Ближайшее
 * место в разговоре:»), переход к месту в разговоре. Главный прокол помечен
 * плашкой.
 */
export const CallGoalCriterionRow = ({ criterion, onOpenHighlight }: CallGoalCriterionRowProps) => {
    const mark = goalCriterionMark(criterion);
    return (
        <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2">
            <span
                aria-hidden
                className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${TONE_SOFT[mark.tone]}`}
            >
                {mark.symbol}
            </span>
            <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="sr-only">{mark.label}:</span>
                    <span className="break-words">{criterion.title}</span>
                    {criterion.mainFailure && (
                        <ToneBadge tone="destructive" variant="soft">
                            {T.mainFailureMark}
                        </ToneBadge>
                    )}
                </div>
                <CallQuote quote={criterion.quote} caption={criterionQuoteCaption(criterion)} />
                <CallShowInTextButton
                    highlightId={criterion.highlightId}
                    onOpen={onOpenHighlight}
                />
            </div>
        </li>
    );
};
