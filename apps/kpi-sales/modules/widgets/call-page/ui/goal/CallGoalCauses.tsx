'use client';

import { useState } from 'react';
import type { CallPageGoalCauseDto } from '@/modules/entities/call-page';
import { CALL_GOAL_CAUSES_SHOWN, collapseList } from '../../lib/call-collapse';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { CallGoalCauseRow } from './CallGoalCauseRow';
import { CallMoreToggle } from './CallMoreToggle';

const T = CALL_GOAL_LAYOUT_TEXT.goal;

interface CallGoalCausesProps {
    causes: readonly CallPageGoalCauseDto[];
    onOpenHighlight: (id: string | null) => void;
}

/**
 * «За счёт чего:» — причины главного прокола по порядку, первая —
 * первопричина. На коротком звонке причин бывает много: сначала видны
 * первые две, остальные — по «ещё N».
 */
export const CallGoalCauses = ({ causes, onOpenHighlight }: CallGoalCausesProps) => {
    const [open, setOpen] = useState(false);
    const collapsed = collapseList(causes, CALL_GOAL_CAUSES_SHOWN);
    const visible = open ? causes : collapsed.shown;
    return (
        <div className="space-y-2">
            <p className="font-medium">{T.causes}</p>
            <ol className="space-y-2">
                {visible.map((cause, position) => (
                    <CallGoalCauseRow
                        key={`${position}-${cause.text}`}
                        cause={cause}
                        root={position === 0}
                        onOpenHighlight={onOpenHighlight}
                    />
                ))}
            </ol>
            <CallMoreToggle
                hidden={collapsed.hidden.length}
                open={open}
                onToggle={() => setOpen(value => !value)}
            />
        </div>
    );
};
