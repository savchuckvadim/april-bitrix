'use client';

import { ArrowRight } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui/badges';
import type { CallBadgePillView } from '../../lib/call-badges';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { CALL_GOAL_WRAPPING_BADGE } from './call-goal.classes';

const T = CALL_GOAL_LAYOUT_TEXT.badges;

interface CallBadgePillProps {
    pill: CallBadgePillView;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Плашка бейджа. У пункта есть место в разговоре — плашка нажимается
 * (ведёт к цитате) и это видно без наведения: стрелка внутри, а для
 * экранного чтения — «…: показать в разговоре». Места нет — без стрелки.
 */
export const CallBadgePill = ({ pill, onOpenHighlight }: CallBadgePillProps) => {
    const { highlightId } = pill;
    if (!highlightId) {
        return (
            <ToneBadge tone={pill.tone} variant="soft" className={CALL_GOAL_WRAPPING_BADGE}>
                {pill.text}
            </ToneBadge>
        );
    }
    return (
        <button
            type="button"
            title={T.showInText}
            aria-label={T.showInTextLabel(pill.text)}
            className="max-w-full cursor-pointer rounded-md hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onOpenHighlight(highlightId)}
        >
            <ToneBadge tone={pill.tone} variant="soft" className={CALL_GOAL_WRAPPING_BADGE}>
                {pill.text}
                <ArrowRight aria-hidden />
            </ToneBadge>
        </button>
    );
};
