import { describe, expect, it } from 'vitest';
import type { PlanNorm } from '../../model/plans-by-day.types';
import {
    calendarMonthPlan,
    calendarRowCells,
    shareMarkOf,
    weekdayOf,
} from '../plan-calendar-view.util';
import {
    cleanPlanComment,
    parsePlanDayReason,
    parsePlanDayShare,
    parsePlanOverrideValue,
    reasonForShare,
} from '../plan-day-form.util';
import { planNormRequest } from '../plan-norm-form.util';
import {
    canDeleteNorm,
    formatPlanDay,
    formatPlanNumber,
    groupPlanNorms,
    isBeginningNorm,
} from '../plan-norms-view.util';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Экран планов по дням: нормы группами с действующей и будущей версией,
 * форма новой нормы, отметка дня и правка, клетки календаря.
 */

const norm = (patch: Partial<PlanNorm>): PlanNorm => ({
    id: 'id',
    userId: null,
    code: 'calls_done',
    periodUnit: 'month',
    value: 100,
    validFrom: '2026-12-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

describe('нормы', () => {
    const norms = [
        norm({
            id: 'a1',
            validFrom: '2000-01-01',
            status: 'superseded',
            value: 80,
        }),
        norm({
            id: 'a2',
            validFrom: '2026-12-01',
            status: 'active',
            value: 100,
        }),
        norm({
            id: 'a3',
            validFrom: '2027-02-01',
            status: 'future',
            value: 130,
        }),
        norm({
            id: 'a4',
            validFrom: '2027-01-01',
            status: 'future',
            value: 120,
        }),
        norm({ id: 'b1', userId: 25, status: 'active', value: 40 }),
        norm({
            id: 'c1',
            code: 'presentations_done',
            status: 'future',
            validFrom: '2027-01-01',
        }),
    ];
    const groups = groupPlanNorms(norms, ['presentations_done', 'calls_done']);

    it('группы — по показателю и адресату, в порядке каталога, «для всех» первой', () => {
        expect(groups.map(group => group.key)).toEqual([
            'presentations_done:all',
            'calls_done:all',
            'calls_done:25',
        ]);
    });

    it('в группе — действующая версия, ближайшая будущая и история новыми сверху', () => {
        const all = groups[1]!;
        expect(all.active?.id).toBe('a2');
        expect(all.next?.id).toBe('a4');
        expect(all.versions.map(item => item.id)).toEqual([
            'a3',
            'a4',
            'a2',
            'a1',
        ]);
        expect(groups[0]?.active).toBeNull();
    });

    it('удалить можно только будущую; перенос — «всегда»', () => {
        expect(canDeleteNorm(norm({ status: 'future' }))).toBe(true);
        expect(canDeleteNorm(norm({ status: 'active' }))).toBe(false);
        expect(canDeleteNorm(norm({ status: 'superseded' }))).toBe(false);
        expect(isBeginningNorm(norm({ validFrom: '2000-01-01' }))).toBe(true);
        expect(formatPlanDay('2026-12-11')).toBe('11.12.2026');
        expect(formatPlanNumber(4.761905)).toBe('4,76');
    });

    it('форма новой нормы: «все» — без сотрудников, запятая — как точка', () => {
        expect(
            planNormRequest({
                code: 'calls_done',
                recipients: 'all',
                userIds: [],
                value: '12,5',
                unit: 'week',
                validFrom: '2026-12-15',
            }),
        ).toEqual({
            request: {
                code: 'calls_done',
                value: 12.5,
                periodUnit: 'week',
                validFrom: '2026-12-15',
            },
        });
        expect(
            planNormRequest({
                code: 'calls_done',
                recipients: 'selected',
                userIds: ['25'],
                value: '40',
                unit: 'day',
                validFrom: '2026-12-15',
            }),
        ).toMatchObject({ request: { userId: 25 } });
    });

    it('форма новой нормы: пустое или отрицательное значение, нет даты — ошибка словами', () => {
        const base = {
            code: 'calls_done',
            recipients: 'all' as const,
            userIds: [],
            unit: 'month' as const,
        };
        expect(
            planNormRequest({ ...base, value: '', validFrom: '2026-12-15' }),
        ).toEqual({
            error: PLANS_BY_DAY_TEXT.add.badValue,
        });
        expect(
            planNormRequest({ ...base, value: '-1', validFrom: '2026-12-15' }),
        ).toEqual({
            error: PLANS_BY_DAY_TEXT.add.badValue,
        });
        expect(planNormRequest({ ...base, value: '5', validFrom: '' })).toEqual(
            {
                error: PLANS_BY_DAY_TEXT.add.badDate,
            },
        );
    });
});

describe('отметка дня и правка', () => {
    it('доля дня и причина из выбора; у «был» причины нет', () => {
        expect(parsePlanDayShare('0.5')).toBe(0.5);
        expect(parsePlanDayShare('0')).toBe(0);
        expect(parsePlanDayShare('2')).toBeNull();
        expect(parsePlanDayReason('sick')).toBe('sick');
        expect(parsePlanDayReason('none')).toBeNull();
        expect(reasonForShare(1, 'sick')).toBeNull();
        expect(reasonForShare(0, 'sick')).toBe('sick');
    });

    it('правка: число от нуля до сотых, пустой комментарий — null', () => {
        expect(parsePlanOverrideValue('3,456')).toBe(3.46);
        expect(parsePlanOverrideValue('')).toBeNull();
        expect(parsePlanOverrideValue('-2')).toBeNull();
        expect(cleanPlanComment('  ')).toBeNull();
        expect(cleanPlanComment(' болел ')).toBe('болел');
    });
});

describe('клетки календаря', () => {
    const calendar = {
        days: [
            { day: '2026-12-11', working: true },
            { day: '2026-12-12', working: false },
        ],
    };
    const user = {
        userId: 25,
        marks: [
            {
                userId: 25,
                day: '2026-12-11',
                share: 0,
                reason: 'sick',
                comment: null,
                updatedBy: 1,
                updatedAt: null,
            },
        ],
        overrides: [
            {
                userId: 25,
                day: '2026-12-11',
                code: 'calls_done',
                value: 2,
                comment: null,
                updatedBy: 1,
                updatedAt: null,
            },
        ],
        plans: [{ code: 'calls_done', plan: 2, days: [2, 0] }],
    };

    it('отметка, правка выбранного показателя и план дня по порядку дней', () => {
        const cells = calendarRowCells(calendar, user, 'calls_done');
        expect(
            cells.map(cell => [
                cell.day,
                cell.working,
                cell.shareMark,
                cell.plan,
            ]),
        ).toEqual([
            ['2026-12-11', true, '✕', 2],
            ['2026-12-12', false, '', 0],
        ]);
        expect(cells[0]?.override?.value).toBe(2);
        expect(
            calendarRowCells(calendar, user, 'sales_count')[0]?.override,
        ).toBeNull();
        expect(calendarMonthPlan(user, 'calls_done')).toBe(2);
        expect(calendarMonthPlan(user, 'sales_count')).toBeNull();
    });

    it('значки доли и день недели', () => {
        expect(shareMarkOf(0.5)).toBe('½');
        expect(shareMarkOf(1)).toBe('');
        expect(shareMarkOf(undefined)).toBe('');
        expect(weekdayOf('2026-12-11')).toBe('пт');
    });
});
