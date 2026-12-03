'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { goalCriteriaKey, goalNeutralNote } from '../../lib/call-goal';
import { CallGoalCriteria } from './CallGoalCriteria';
import { CallGoalFailure } from './CallGoalFailure';
import { CallGoalLevelTexts } from './CallGoalLevelTexts';
import { CallGoalTitle } from './CallGoalTitle';

interface CallGoalCardProps {
    goal: CallPageGoalDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Карточка цели раскладки «от цели»: заголовок с плашками уровней (цель не
 * определена — под ним спокойная строка с сервера), уровни словами
 * клиента, главный прокол и «за счёт чего», критерии по уровням. Оценок и
 * советов здесь нет — только факты разбора.
 */
export const CallGoalCard = ({ goal, onOpenHighlight }: CallGoalCardProps) => (
    <SectionCard
        title={<CallGoalTitle goal={goal} />}
        description={goalNeutralNote(goal) ?? undefined}
    >
        <div className="space-y-4 text-sm">
            <CallGoalLevelTexts goal={goal} />
            {goal.mainFailure && (
                <CallGoalFailure
                    goal={goal}
                    failure={goal.mainFailure}
                    onOpenHighlight={onOpenHighlight}
                />
            )}
            {/* Другая цель или уровень прокола — блок заново, раскрытие пересчитывается. */}
            <CallGoalCriteria
                key={goalCriteriaKey(goal)}
                goal={goal}
                onOpenHighlight={onOpenHighlight}
            />
        </div>
    </SectionCard>
);
