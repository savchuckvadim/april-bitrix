'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import { callBadgeRows, hasBadges } from '../../lib/call-badges';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { CallBadgeRow } from './CallBadgeRow';

const T = CALL_GOAL_LAYOUT_TEXT.badges;

interface CallBadgesCardProps {
    checkpoints: readonly CallPageCheckpointDto[];
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Бейджи по пунктам методики: про клиента — что он сказал; про менеджера —
 * что сделал, чего не сделал из обязательного и какие ошибки допустил.
 * Плашек нет — карточки нет.
 */
export const CallBadgesCard = ({ checkpoints, onOpenHighlight }: CallBadgesCardProps) => {
    const rows = callBadgeRows(checkpoints);
    if (!hasBadges(rows)) return null;
    return (
        <SectionCard title={T.title}>
            <div className="space-y-4 text-sm">
                <CallBadgeRow
                    title={T.client}
                    pills={rows.client}
                    onOpenHighlight={onOpenHighlight}
                />
                <CallBadgeRow
                    title={T.manager}
                    pills={rows.manager}
                    onOpenHighlight={onOpenHighlight}
                />
            </div>
        </SectionCard>
    );
};
