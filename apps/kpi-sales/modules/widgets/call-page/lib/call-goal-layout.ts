/**
 * Раскладка страницы звонка «от цели»: когда она включается и что в ней
 * есть. Вид разбора портала `goal` — только пожелание: старый разбор и
 * методика без целей и групп рисуются как полная страница. Чистые функции.
 */
import type {
    CallPageGoalDto,
    CallPageMethodologyDto,
    CallPageMethodologyGroupDto,
} from '@/modules/entities/call-page';
import type { CallView } from '@/modules/entities/call-view';

/** Раскладка «от цели»: блок цели есть не у каждого типа звонка. */
export interface CallGoalLayout {
    goal: CallPageGoalDto | null;
}

/** Блок цели из ответа; его нет (старый разбор, тип без цели) или он битый — null. */
export const goalOf = (
    methodology: Pick<CallPageMethodologyDto, 'goal'> | null,
): CallPageGoalDto | null => {
    const goal = methodology?.goal;
    return goal && Array.isArray(goal.levels) ? goal : null;
};

/** Группы пунктов из ответа; нет ни одной — null. */
export const groupsOf = (
    methodology: Pick<CallPageMethodologyDto, 'groups'> | null,
): CallPageMethodologyGroupDto[] | null => {
    const groups = methodology?.groups;
    return Array.isArray(groups) && groups.length > 0 ? groups : null;
};

/**
 * Раскладка «от цели» включается при виде `goal`, когда в ответе есть блок
 * цели или группы пунктов. Иначе null — страница рисуется как полная.
 */
export function goalLayoutOf(
    view: Pick<CallView, 'mode'>,
    methodology: CallPageMethodologyDto | null,
): CallGoalLayout | null {
    if (view.mode !== 'goal') return null;
    const goal = goalOf(methodology);
    if (goal === null && groupsOf(methodology) === null) return null;
    return { goal };
}
