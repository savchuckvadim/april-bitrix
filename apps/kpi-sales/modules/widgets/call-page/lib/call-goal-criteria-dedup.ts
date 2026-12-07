/**
 * Раскладка «от цели»: пункты методики, которые уже показаны критериями в
 * карточке цели, в карточке методики не повторяются. Группа, все пункты
 * которой — критерии, пропадает сама (пустые группы не рисуются); частично —
 * остаётся без них. Чистые функции.
 *
 * Ключа «код пункта» в ответе нет ни у пункта, ни у критерия (бэк знает его,
 * но не отдаёт). Поэтому пункт и критерий сопоставляются так: одна и та же
 * подсветка (`highlightId` — сервер кладёт в критерий подсветку строки
 * пункта) или точное название (сервер берёт название критерия из строки
 * пункта). Когда бэк начнёт отдавать код — сравнивать по нему.
 */
import type {
    CallPageCheckpointDto,
    CallPageGoalCriterionDto,
    CallPageGoalDto,
    CallPageMethodologyDto,
} from '@/modules/entities/call-page';

type CriterionKey = Pick<CallPageGoalCriterionDto, 'title' | 'highlightId'>;
type CheckpointKey = Pick<CallPageCheckpointDto, 'title' | 'highlightId'>;

/** Все критерии всех уровней цели. */
const criteriaOf = (goal: Pick<CallPageGoalDto, 'levels'>): CriterionKey[] =>
    goal.levels.flatMap(level => (Array.isArray(level.criteria) ? level.criteria : []));

/** Пункт показан критерием цели: та же подсветка или то же название. */
export const isGoalCriterionCheckpoint = (
    checkpoint: CheckpointKey,
    criteria: readonly CriterionKey[],
): boolean =>
    criteria.some(
        criterion =>
            (typeof criterion.highlightId === 'string' &&
                criterion.highlightId !== '' &&
                criterion.highlightId === checkpoint.highlightId) ||
            criterion.title === checkpoint.title,
    );

/**
 * Методика для карточки раскладки «от цели» — без пунктов-критериев цели.
 * Цели нет или критериев нет — методика как есть. Числа сводки («Выполнено
 * пунктов: N из M») сервер считал по всем пунктам — они не меняются.
 */
export function methodologyWithoutGoalCriteria(
    methodology: CallPageMethodologyDto | null,
    goal: Pick<CallPageGoalDto, 'levels'> | null,
): CallPageMethodologyDto | null {
    if (methodology === null || goal === null) return methodology;
    const criteria = criteriaOf(goal);
    if (criteria.length === 0) return methodology;
    const checkpoints = methodology.checkpoints.filter(
        checkpoint => !isGoalCriterionCheckpoint(checkpoint, criteria),
    );
    return checkpoints.length === methodology.checkpoints.length
        ? methodology
        : { ...methodology, checkpoints };
}
