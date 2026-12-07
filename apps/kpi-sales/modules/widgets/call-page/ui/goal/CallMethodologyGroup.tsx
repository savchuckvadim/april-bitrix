'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { CallMethodologyGroupView } from '../../lib/call-methodology-groups';
import { CallCheckpointRow } from '../CallCheckpointRow';
import { CALL_GOAL_WRAPPING_BADGE } from './call-goal.classes';
import { CallDisclosureButton } from './CallDisclosureButton';

interface CallMethodologyGroupProps {
    group: CallMethodologyGroupView;
    /** id списка пунктов на странице — для связи с заголовком. */
    contentId: string;
    open: boolean;
    onToggle: () => void;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Группа пунктов методики: название и короткая отметка состояния, по
 * нажатию — пункты той же строкой, что в обычном списке методики. Без
 * разделителей между группами — как уровни в критериях цели.
 */
export const CallMethodologyGroup = ({
    group,
    contentId,
    open,
    onToggle,
    onOpenHighlight,
}: CallMethodologyGroupProps) => {
    return (
        <li className="space-y-2">
            <CallDisclosureButton open={open} onToggle={onToggle} controlsId={contentId}>
                <span className="break-words font-medium">{group.title}</span>
                {group.mark && (
                    <ToneBadge
                        tone={group.mark.tone}
                        variant="soft"
                        className={CALL_GOAL_WRAPPING_BADGE}
                    >
                        {group.mark.text}
                    </ToneBadge>
                )}
            </CallDisclosureButton>
            {open && (
                <ul id={contentId} className="space-y-2 pl-6">
                    {group.checkpoints.map((checkpoint, position) => (
                        <CallCheckpointRow
                            key={`${position}-${checkpoint.title}`}
                            checkpoint={checkpoint}
                            onOpenHighlight={onOpenHighlight}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
};
