'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { CallBadgePillView } from '../../lib/call-badges';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { CALL_GOAL_WRAPPING_BADGE } from './call-goal.classes';

interface CallBadgePillProps {
    pill: CallBadgePillView;
    onOpenHighlight: (id: string | null) => void;
}

/** Плашка бейджа; у пункта есть место в разговоре — нажатие ведёт к цитате. */
export const CallBadgePill = ({ pill, onOpenHighlight }: CallBadgePillProps) => {
    const badge = (
        <ToneBadge tone={pill.tone} variant="soft" className={CALL_GOAL_WRAPPING_BADGE}>
            {pill.text}
        </ToneBadge>
    );
    const { highlightId } = pill;
    if (!highlightId) return badge;
    return (
        <button
            type="button"
            title={CALL_GOAL_LAYOUT_TEXT.badges.showInText}
            className="max-w-full cursor-pointer rounded-md hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onOpenHighlight(highlightId)}
        >
            {badge}
        </button>
    );
};
