'use client';

import type { CallBadgePillView } from '../../lib/call-badges';
import { CALL_GOAL_SUBHEADING } from './call-goal.classes';
import { CallBadgePill } from './CallBadgePill';

interface CallBadgeRowProps {
    title: string;
    pills: CallBadgePillView[];
    onOpenHighlight: (id: string | null) => void;
}

/** Строка плашек «Про клиента» или «Про менеджера»; пустая не рисуется. */
export const CallBadgeRow = ({ title, pills, onOpenHighlight }: CallBadgeRowProps) => {
    if (pills.length === 0) return null;
    return (
        <div className="space-y-1">
            <h3 className={CALL_GOAL_SUBHEADING}>{title}</h3>
            <ul className="flex flex-wrap gap-2">
                {pills.map(pill => (
                    <li key={pill.key} className="max-w-full">
                        <CallBadgePill pill={pill} onOpenHighlight={onOpenHighlight} />
                    </li>
                ))}
            </ul>
        </div>
    );
};
