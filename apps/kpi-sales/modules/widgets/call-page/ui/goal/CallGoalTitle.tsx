import { ToneBadge } from '@workspace/april-ui/badges';
import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { goalLevelPill } from '../../lib/call-goal';
import { CALL_GOAL_WRAPPING_BADGE } from './call-goal.classes';

interface CallGoalTitleProps {
    goal: Pick<CallPageGoalDto, 'title' | 'levels'>;
}

/**
 * Заголовок карточки цели и рядом — плашка на каждый уровень: «Цель-минимум:
 * не достигнута · 4 из 6». На узком экране плашки переносятся под заголовок.
 */
export const CallGoalTitle = ({ goal }: CallGoalTitleProps) => (
    <span className="flex flex-wrap items-center gap-2 leading-snug">
        <span className="break-words">{goal.title}</span>
        {goal.levels.map(level => {
            const pill = goalLevelPill(level);
            return (
                <ToneBadge
                    key={level.code}
                    tone={pill.tone}
                    variant="soft"
                    className={CALL_GOAL_WRAPPING_BADGE}
                >
                    {pill.text}
                </ToneBadge>
            );
        })}
    </span>
);
