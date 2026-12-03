'use client';

import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { openGoalLevelCode } from '../../lib/call-goal';
import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';
import { useOpenKeys } from '../../model/use-open-keys';
import { CALL_GOAL_SUBHEADING } from './call-goal.classes';
import { CallGoalLevelSection } from './CallGoalLevelSection';

const T = CALL_GOAL_LAYOUT_TEXT.goal;

interface CallGoalCriteriaProps {
    goal: Pick<CallPageGoalDto, 'levels' | 'mainFailure'>;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Критерии цели по уровням. Сразу раскрыт уровень главного прокола, без
 * прокола — первый; остальные раскрываются нажатием на заголовок. Начальное
 * раскрытие берётся один раз — карточка цели пересобирает блок по ключу
 * (goalCriteriaKey), когда меняется цель или уровень прокола.
 */
export const CallGoalCriteria = ({ goal, onOpenHighlight }: CallGoalCriteriaProps) => {
    const initial = openGoalLevelCode(goal);
    const { isOpen, toggle } = useOpenKeys(initial === null ? [] : [initial]);
    if (goal.levels.length === 0) return null;
    return (
        <div className="space-y-2">
            <h3 className={CALL_GOAL_SUBHEADING}>{T.criteria}</h3>
            <ul className="space-y-2">
                {goal.levels.map((level, position) => (
                    <CallGoalLevelSection
                        key={level.code}
                        level={level}
                        contentId={`call-goal-level-${position}`}
                        open={isOpen(level.code)}
                        onToggle={() => toggle(level.code)}
                        onOpenHighlight={onOpenHighlight}
                    />
                ))}
            </ul>
        </div>
    );
};
