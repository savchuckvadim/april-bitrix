'use client';

import type { CallBadgePillView } from '../../lib/call-badges';
import { CALL_BADGES_NOT_DONE_SHOWN, collapseList } from '../../lib/call-collapse';
import { CALL_GOAL_SUBHEADING } from './call-goal.classes';
import { CallBadgePill } from './CallBadgePill';
import { CallBadgesMore } from './CallBadgesMore';

interface CallBadgeRowProps {
    title: string;
    pills: CallBadgePillView[];
    onOpenHighlight: (id: string | null) => void;
}

const isNotDone = (pill: CallBadgePillView): boolean => pill.notDone;

/**
 * Строка плашек «Про клиента» или «Про менеджера»; пустая не рисуется.
 * Плашек «не сделано» сначала видно не больше четырёх, остальные — по
 * «ещё N» в конце строки (на коротком звонке их бывает десяток).
 */
export const CallBadgeRow = ({ title, pills, onOpenHighlight }: CallBadgeRowProps) => {
    if (pills.length === 0) return null;
    const collapsed = collapseList(pills, CALL_BADGES_NOT_DONE_SHOWN, isNotDone);
    return (
        <div className="space-y-1">
            <h3 className={CALL_GOAL_SUBHEADING}>{title}</h3>
            <ul className="flex flex-wrap items-center gap-2">
                {collapsed.shown.map(pill => (
                    <li key={pill.key} className="max-w-full">
                        <CallBadgePill pill={pill} onOpenHighlight={onOpenHighlight} />
                    </li>
                ))}
                {collapsed.hidden.length > 0 && (
                    <CallBadgesMore pills={collapsed.hidden} onOpenHighlight={onOpenHighlight} />
                )}
            </ul>
        </div>
    );
};
