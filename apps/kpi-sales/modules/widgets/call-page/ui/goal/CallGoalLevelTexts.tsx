import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { goalLevelTexts } from '../../lib/call-goal';
import { CALL_GOAL_SUBHEADING } from './call-goal.classes';

interface CallGoalLevelTextsProps {
    goal: Pick<CallPageGoalDto, 'levels'>;
}

/** Уровни цели словами клиента: «Цель-максимум — договор и счёт отправляем…». */
export const CallGoalLevelTexts = ({ goal }: CallGoalLevelTextsProps) => {
    const texts = goalLevelTexts(goal);
    if (texts.length === 0) return null;
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            {texts.map(item => (
                <div
                    key={item.code}
                    className="min-w-0 space-y-1 rounded-md bg-muted/50 px-3 py-2"
                >
                    <p className={CALL_GOAL_SUBHEADING}>{item.title}</p>
                    <p className="break-words">{item.text}</p>
                </div>
            ))}
        </div>
    );
};
