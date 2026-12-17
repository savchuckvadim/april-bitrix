import { describe, expect, it } from 'vitest';
import { planDayMarkRequest, planOverrideRequest } from '../plan-day-form.util';
import {
    isPlanDay,
    isPlanMonth,
    parsePlanValue,
    planCommentError,
} from '../plan-limits.util';
import {
    planNormRequest,
    type PlanNormFormDraft,
} from '../plan-norm-form.util';
import {
    PLAN_DAY_MAX,
    PLAN_DAY_MIN,
    PLAN_LIMITS,
    PLAN_MONTH_MAX,
    PLAN_MONTH_MIN,
    planValueInputLength,
} from '../plans-by-day.limits';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Пределы бэка проверяются до запроса: значение нормы 0…2 147 483 647,
 * правка дня — до 999 999 999 999,99, комментарий правки ≤ 255, дня ≤ 1000,
 * месяц и дата — в 2000–2100 годах. Не прошло — русский текст, запроса
 * нет (раньше сервер отвечал 400, а человек видел «попробуйте ещё раз»).
 */

const T = PLANS_BY_DAY_TEXT;

const draft = (patch: Partial<PlanNormFormDraft>): PlanNormFormDraft => ({
    code: 'calls_done',
    recipients: 'selected',
    userIds: ['25'],
    value: '10',
    unit: 'month',
    validFrom: '2026-12-16',
    ...patch,
});

describe('пределы — те же числа, что у бэка', () => {
    it('plan-days.const и plan-days-common.dto', () => {
        // PLAN_NORM_VALUE_MAX = PLAN_INT_MAX = 2³¹ − 1
        expect(PLAN_LIMITS.normValueMax).toBe(2 ** 31 - 1);
        // PLAN_VALUE_MAX — DECIMAL(14,2)
        expect(PLAN_LIMITS.overrideValueMax).toBe(999_999_999_999.99);
        // PLAN_DAY_TEXT_LIMITS
        expect(PLAN_LIMITS.dayComment).toBe(1000);
        expect(PLAN_LIMITS.overrideComment).toBe(255);
        // PLAN_MONTH_PATTERN / PLAN_DAY_PATTERN: 2000–2100
        expect([PLAN_MONTH_MIN, PLAN_MONTH_MAX]).toEqual([
            '2000-01',
            '2100-12',
        ]);
        expect([PLAN_DAY_MIN, PLAN_DAY_MAX]).toEqual([
            '2000-01-01',
            '2100-12-31',
        ]);
    });

    it('maxLength поля значения вмещает предел с сотыми', () => {
        expect(planValueInputLength(PLAN_LIMITS.normValueMax)).toBe(
            '2147483647,00'.length,
        );
        expect(planValueInputLength(PLAN_LIMITS.overrideValueMax)).toBe(
            '999999999999,99'.length,
        );
    });

    it('тексты называют предел числом, как его читает человек', () => {
        expect(T.add.badValue).toMatch(/2\s147\s483\s647/);
        expect(T.day.badOverrideValue).toMatch(/999\s999\s999\s999,99/);
        expect(T.day.longDayComment).toContain('1000');
        expect(T.day.longOverrideComment).toContain('255');
        expect(T.calendar.badMonth).toContain('2000');
        expect(T.calendar.badMonth).toContain('2100');
    });
});

describe('месяц и дата — 2000–2100 годы', () => {
    it('месяц', () => {
        expect(isPlanMonth('2000-01')).toBe(true);
        expect(isPlanMonth('2100-12')).toBe(true);
        expect(isPlanMonth('1999-12')).toBe(false);
        expect(isPlanMonth('2101-01')).toBe(false);
        expect(isPlanMonth('2026-13')).toBe(false);
        expect(isPlanMonth('')).toBe(false);
    });

    it('дата: годы и существование дня', () => {
        expect(isPlanDay('2000-01-01')).toBe(true);
        expect(isPlanDay('2100-12-31')).toBe(true);
        expect(isPlanDay('2028-02-29')).toBe(true);
        expect(isPlanDay('1999-12-31')).toBe(false);
        expect(isPlanDay('2101-01-01')).toBe(false);
        expect(isPlanDay('2026-02-30')).toBe(false);
        expect(isPlanDay('2026-12-1')).toBe(false);
    });
});

describe('parsePlanValue', () => {
    it('от 0 до предела, запятая — как точка, до сотых', () => {
        expect(parsePlanValue('0', 10)).toBe(0);
        expect(parsePlanValue('3,456', 10)).toBe(3.46);
        expect(parsePlanValue(' 10 ', 10)).toBe(10);
    });

    it('пусто, не число, меньше нуля, больше предела — null', () => {
        expect(parsePlanValue('', 10)).toBeNull();
        expect(parsePlanValue('abc', 10)).toBeNull();
        expect(parsePlanValue('-1', 10)).toBeNull();
        expect(parsePlanValue('10.01', 10)).toBeNull();
    });
});

describe('planCommentError', () => {
    it('длиннее предела — текст, иначе null; пробелы по краям не считаются', () => {
        expect(planCommentError('a'.repeat(5), 5, 'длинно')).toBeNull();
        expect(
            planCommentError(`  ${'a'.repeat(5)}  `, 5, 'длинно'),
        ).toBeNull();
        expect(planCommentError('a'.repeat(6), 5, 'длинно')).toBe('длинно');
    });
});

describe('новая норма — пределы до запроса', () => {
    it('значение 0…2 147 483 647', () => {
        expect(planNormRequest(draft({ value: '2147483647' }))).toMatchObject({
            request: { value: 2_147_483_647 },
        });
        expect(planNormRequest(draft({ value: '0' }))).toMatchObject({
            request: { value: 0 },
        });
        expect(planNormRequest(draft({ value: '2147483648' }))).toEqual({
            error: T.add.badValue,
        });
    });

    it('дата «действует с» — в 2000–2100 годах и существует', () => {
        expect(planNormRequest(draft({ validFrom: '' }))).toEqual({
            error: T.add.badDate,
        });
        ['1999-12-31', '2101-01-01', '2026-02-30'].forEach(validFrom => {
            expect(planNormRequest(draft({ validFrom }))).toEqual({
                error: T.add.badDateRange,
            });
        });
        expect(
            planNormRequest(draft({ validFrom: '2000-01-01' })),
        ).toMatchObject({ request: { validFrom: '2000-01-01' } });
    });
});

describe('правка плана на день — пределы до запроса', () => {
    it('число до 999 999 999 999,99, комментарий до 255 знаков', () => {
        expect(planOverrideRequest('999999999999,99', ' выезд ')).toEqual({
            request: { value: 999_999_999_999.99, comment: 'выезд' },
        });
        expect(planOverrideRequest('1000000000000', '')).toEqual({
            error: T.day.badOverrideValue,
        });
        expect(planOverrideRequest('-1', '')).toEqual({
            error: T.day.badOverrideValue,
        });
        expect(planOverrideRequest('5', 'а'.repeat(255))).toMatchObject({
            request: { value: 5 },
        });
        expect(planOverrideRequest('5', 'а'.repeat(256))).toEqual({
            error: T.day.longOverrideComment,
        });
    });
});

describe('отметка дня — комментарий до 1000 знаков', () => {
    it('в пределе — запрос; длиннее — текст', () => {
        expect(planDayMarkRequest(0, 'sick', 'а'.repeat(1000))).toMatchObject({
            request: { share: 0, reason: 'sick' },
        });
        expect(planDayMarkRequest(0, 'sick', 'а'.repeat(1001))).toEqual({
            error: T.day.longDayComment,
        });
    });

    it('был весь день — без причины, пустой комментарий — null', () => {
        expect(planDayMarkRequest(1, 'sick', '  ')).toEqual({
            request: { share: 1, reason: null, comment: null },
        });
    });
});
