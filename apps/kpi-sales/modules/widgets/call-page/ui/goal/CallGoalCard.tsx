'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { CallGoalCriteria } from './CallGoalCriteria';
import { CallGoalFailure } from './CallGoalFailure';
import { CallGoalLevelTexts } from './CallGoalLevelTexts';
import { CallGoalTitle } from './CallGoalTitle';

interface CallGoalCardProps {
    goal: CallPageGoalDto;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Карточка цели раскладки «от цели»: заголовок с плашками уровней, уровни
 * словами клиента, главный прокол и «за счёт чего», критерии по уровням.
 * Оценок и советов здесь нет — только факты разбора.
 */
export const CallGoalCard = ({ goal, onOpenHighlight }: CallGoalCardProps) => (
    <SectionCard title={<CallGoalTitle goal={goal} />}>
        <div className="space-y-4 text-sm">
            <CallGoalLevelTexts goal={goal} />
            {goal.mainFailure && (
                <CallGoalFailure
                    goal={goal}
                    failure={goal.mainFailure}
                    onOpenHighlight={onOpenHighlight}
                />
            )}
            <CallGoalCriteria goal={goal} onOpenHighlight={onOpenHighlight} />
        </div>
    </SectionCard>
);
