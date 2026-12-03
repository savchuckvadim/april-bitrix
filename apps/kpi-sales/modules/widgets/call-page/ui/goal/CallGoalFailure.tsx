'use client';

import type {
    CallPageGoalDto,
    CallPageGoalFailureDto,
} from '@/modules/entities/call-page';
import { goalCausesMode, goalFailureLabel } from '../../lib/call-goal';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { CALL_GOAL_SUBHEADING } from './call-goal.classes';
import { CallGoalCauseRow } from './CallGoalCauseRow';

const T = CALL_GOAL_LAYOUT_TEXT.goal;

interface CallGoalFailureProps {
    goal: Pick<CallPageGoalDto, 'levels' | 'mainFailure'>;
    failure: CallPageGoalFailureDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Главный прокол: формулировка и «за счёт чего» — причины по порядку,
 * первая — первопричина. Ошибок менеджера не нашлось — спокойная строка про
 * обстоятельства клиента; причин нет и обстоятельств нет — только прокол.
 */
export const CallGoalFailure = ({ goal, failure, onOpenHighlight }: CallGoalFailureProps) => {
    const mode = goalCausesMode(failure);
    return (
        <section className="space-y-2 rounded-md border border-destructive/40 px-3 py-2">
            <h3 className={CALL_GOAL_SUBHEADING}>{goalFailureLabel(goal)}</h3>
            <p className="break-words text-base font-semibold">{failure.text}</p>
            {mode === 'circumstances' && (
                <p className="text-muted-foreground">{T.circumstances}</p>
            )}
            {mode === 'causes' && (
                <div className="space-y-2">
                    <p className="font-medium">{T.causes}</p>
                    <ol className="space-y-2">
                        {failure.causes.map((cause, position) => (
                            <CallGoalCauseRow
                                key={`${position}-${cause.text}`}
                                cause={cause}
                                root={position === 0}
                                onOpenHighlight={onOpenHighlight}
                            />
                        ))}
                    </ol>
                </div>
            )}
        </section>
    );
};
