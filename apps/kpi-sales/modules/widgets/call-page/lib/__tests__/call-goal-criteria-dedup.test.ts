import { describe, expect, it } from 'vitest';
import {
    isGoalCriterionCheckpoint,
    methodologyWithoutGoalCriteria,
} from '../call-goal-criteria-dedup';
import { methodologyGroups } from '../call-methodology-groups';
import { criterion, goal, goalMethodology, maxLevel, minLevel } from './call-goal.fixtures';
import { checkpoint, methodology } from './call-page-view.fixtures';

/*
 * Раскладка «от цели»: пункт, уже показанный критерием цели, в карточке
 * методики не повторяется. Сопоставление — по подсветке или точному
 * названию (кода пункта в ответе нет).
 */

/** Цель, у которой критерии — пункты «Выяснение задач» по названию. */
const goalOver = (titles: string[]) =>
    goal({
        levels: [
            minLevel({
                criteria: titles.map(title => criterion({ title, highlightId: null })),
            }),
        ],
    });

const titlesOf = (value: ReturnType<typeof methodologyWithoutGoalCriteria>) =>
    value?.checkpoints.map(item => item.title) ?? [];

describe('isGoalCriterionCheckpoint — пункт и критерий', () => {
    const criteria = [criterion({ title: 'Назвал цену', highlightId: 'methodology-7' })];

    it('та же подсветка — тот же пункт, даже если название другое', () => {
        expect(
            isGoalCriterionCheckpoint(
                checkpoint({ title: 'Другое', highlightId: 'methodology-7' }),
                criteria,
            ),
        ).toBe(true);
    });

    it('точное название — тот же пункт', () => {
        expect(isGoalCriterionCheckpoint(checkpoint({ title: 'Назвал цену' }), criteria)).toBe(
            true,
        );
    });

    it('подсветки у обоих нет и название другое — не критерий', () => {
        expect(
            isGoalCriterionCheckpoint(
                checkpoint({ title: 'Назвал цену с выгодой' }),
                [criterion({ title: 'Назвал цену', highlightId: null })],
            ),
        ).toBe(false);
    });
});

describe('methodologyWithoutGoalCriteria — методика без критериев цели', () => {
    it('группа, все пункты которой — критерии, не рисуется', () => {
        const value = methodologyWithoutGoalCriteria(
            goalMethodology(),
            goalOver(['Выяснил рабочие задачи клиента', 'Назвал цену с выгодой']),
        );
        expect(titlesOf(value)).not.toContain('Выяснил рабочие задачи клиента');
        const groups = value === null ? null : methodologyGroups(value);
        expect(groups?.map(group => group.title)).toEqual(['Слова клиента', 'Прочие пункты']);
    });

    it('частично — группа остаётся без пунктов-критериев', () => {
        const value = methodologyWithoutGoalCriteria(
            goalMethodology(),
            goalOver(['Назвал цену с выгодой']),
        );
        const groups = value === null ? null : methodologyGroups(value);
        expect(groups?.[0]?.title).toBe('Выяснение задач');
        expect(groups?.[0]?.checkpoints.map(item => item.title)).toEqual([
            'Выяснил рабочие задачи клиента',
        ]);
    });

    it('совпадение по подсветке — тоже убирается', () => {
        const value = methodologyWithoutGoalCriteria(
            goalMethodology(),
            goal({
                levels: [
                    maxLevel({
                        criteria: [criterion({ title: 'Задачи', highlightId: 'methodology-1' })],
                    }),
                ],
            }),
        );
        expect(titlesOf(value)).not.toContain('Выяснил рабочие задачи клиента');
    });

    it('критерии не совпали — методика та же (тот же объект)', () => {
        const source = goalMethodology();
        expect(methodologyWithoutGoalCriteria(source, goal())).toBe(source);
    });

    it('цели нет или методики нет — как есть', () => {
        const source = methodology();
        expect(methodologyWithoutGoalCriteria(source, null)).toBe(source);
        expect(methodologyWithoutGoalCriteria(null, goal())).toBeNull();
    });

    it('числа сводки не пересчитываются', () => {
        const value = methodologyWithoutGoalCriteria(
            goalMethodology(),
            goalOver(['Назвал цену с выгодой']),
        );
        expect(value).toMatchObject({ checkpointsDone: 7, checkpointsTotal: 11 });
    });
});
