'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { CallPageGoalLevelDto } from '@/modules/entities/call-page';
import { goalLevelStatus } from '../../lib/call-goal';
import { CALL_GOAL_WRAPPING_BADGE } from './call-goal.classes';
import { CallDisclosureButton } from './CallDisclosureButton';
import { CallGoalCriterionRow } from './CallGoalCriterionRow';

interface CallGoalLevelSectionProps {
    level: CallPageGoalLevelDto;
    /** id списка критериев на странице — для связи с заголовком. */
    contentId: string;
    open: boolean;
    onToggle: () => void;
    onOpenHighlight: (id: string | null) => void;
}

/** Уровень цели в критериях: заголовок с состоянием, по нажатию — список критериев. */
export const CallGoalLevelSection = ({
    level,
    contentId,
    open,
    onToggle,
    onOpenHighlight,
}: CallGoalLevelSectionProps) => {
    const status = goalLevelStatus(level);
    return (
        <li className="space-y-2">
            <CallDisclosureButton open={open} onToggle={onToggle} controlsId={contentId}>
                <span className="break-words font-medium">{level.title}</span>
                {status.text && (
                    <ToneBadge
                        tone={status.tone}
                        variant="soft"
                        className={CALL_GOAL_WRAPPING_BADGE}
                    >
                        {status.text}
                    </ToneBadge>
                )}
            </CallDisclosureButton>
            {open && (
                <ol id={contentId} className="space-y-2 pl-6">
                    {level.criteria.map((criterion, position) => (
                        <CallGoalCriterionRow
                            key={`${position}-${criterion.title}`}
                            criterion={criterion}
                            onOpenHighlight={onOpenHighlight}
                        />
                    ))}
                </ol>
            )}
        </li>
    );
};
