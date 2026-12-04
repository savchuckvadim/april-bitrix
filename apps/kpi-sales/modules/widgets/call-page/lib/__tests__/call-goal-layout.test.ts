import { describe, expect, it } from 'vitest';
import type { CallPageGoalDto } from '@/modules/entities/call-page';
import { goalLayoutOf, goalOf, groupsOf } from '../call-goal-layout';
import { toggleOpenKey } from '../call-open-keys';
import { goal, goalGroups, goalMethodology } from './call-goal.fixtures';
import { callView, methodology } from './call-page-view.fixtures';

/*
 * Раскладка «от цели» — только при виде goal и блоке цели или группах в
 * ответе. Старый разбор и методика без целей и групп — полная страница.
 */

describe('goalLayoutOf — когда включается раскладка «от цели»', () => {
    const goalView = callView({ mode: 'goal' });

    it('вид goal и цель в ответе — раскладка с целью', () => {
        expect(goalLayoutOf(goalView, goalMethodology())).toEqual({ goal: goal() });
    });

    it('вид goal, цели нет, но есть группы — раскладка без карточки цели', () => {
        expect(goalLayoutOf(goalView, goalMethodology({ goal: undefined }))).toEqual({
            goal: null,
        });
    });

    it('вид goal, цель есть, групп нет — раскладка с целью', () => {
        expect(goalLayoutOf(goalView, goalMethodology({ groups: undefined }))?.goal).toEqual(
            goal(),
        );
    });

    it('вид goal, нет ни цели, ни групп (старый разбор) — полная страница', () => {
        expect(goalLayoutOf(goalView, methodology())).toBeNull();
    });

    it('вид goal, группы пустые и цели нет — полная страница', () => {
        expect(goalLayoutOf(goalView, goalMethodology({ goal: undefined, groups: [] }))).toBeNull();
    });

    it('вид goal, методики нет — полная страница', () => {
        expect(goalLayoutOf(goalView, null)).toBeNull();
    });

    it('другой вид — полная страница, даже если цель и группы пришли', () => {
        expect(goalLayoutOf(callView(), goalMethodology())).toBeNull();
    });
});

describe('goalOf / groupsOf — поля ответа', () => {
    it('битая цель без списка уровней — как без цели', () => {
        const broken = { ...goal(), levels: 'нет' } as unknown as CallPageGoalDto;
        expect(goalOf(goalMethodology({ goal: broken }))).toBeNull();
    });

    it('цель и группы читаются как есть', () => {
        expect(goalOf(goalMethodology())).toEqual(goal());
        expect(groupsOf(goalMethodology())).toEqual(goalGroups());
    });

    it('нет полей — null', () => {
        expect(goalOf(methodology())).toBeNull();
        expect(groupsOf(methodology())).toBeNull();
        expect(groupsOf(null)).toBeNull();
    });
});

describe('toggleOpenKey — раскрытие разделов', () => {
    it('свёрнутый раскрывается, раскрытый сворачивается, исходный набор не меняется', () => {
        const initial = new Set(['min']);
        const opened = toggleOpenKey(initial, 'max');
        expect([...opened].sort()).toEqual(['max', 'min']);
        expect([...toggleOpenKey(opened, 'min')]).toEqual(['max']);
        expect([...initial]).toEqual(['min']);
    });
});
