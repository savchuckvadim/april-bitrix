import { describe, expect, it } from 'vitest';
import type {
    PlanCommonNormPreview,
    PlanNorm,
} from '../../model/plans-by-day.types';
import {
    firstDayOfMonth,
    initialCommonNormDraft,
    keptInPreview,
    planCommonNormRequest,
    replacedRows,
    toggleKeep,
} from '../plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../plan-norms-now.texts';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Форма «Одна норма для всех»: по умолчанию — «в день» с 1-го числа
 * месяца портала; исключения — только из предпросмотра на ту же дату.
 */

const norm = (userId: number | null): PlanNorm => ({
    id: `n-${userId ?? 'all'}`,
    userId,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
});

const PREVIEW: PlanCommonNormPreview = {
    validFrom: '2026-12-01',
    replaced: [norm(25), norm(31)],
    othersReplaced: 0,
};

const DRAFT = { value: '2', unit: 'day' as const, validFrom: '2026-12-01' };

describe('черновик по умолчанию', () => {
    it('с 1-го числа текущего месяца портала, срок — в день, значение пустое', () => {
        expect(firstDayOfMonth('2026-12-17')).toBe('2026-12-01');
        expect(initialCommonNormDraft('2026-12-17')).toEqual({
            value: '',
            unit: 'day',
            validFrom: '2026-12-01',
        });
    });
});

describe('исключения', () => {
    it('галочка ставится и снимается', () => {
        expect(toggleKeep([], 25)).toEqual([25]);
        expect(toggleKeep([25, 31], 25)).toEqual([31]);
    });

    it('уходят только те, кто есть в предпросмотре (дату сменили — прежние отметки не уходят)', () => {
        expect(keptInPreview([25, 77], PREVIEW)).toEqual([25]);
        expect(keptInPreview([25], null)).toEqual([]);
    });

    it('строки предпросмотра — только личные нормы', () => {
        expect(
            replacedRows({ replaced: [norm(null), norm(25)] }).map(
                row => row.userId,
            ),
        ).toEqual([25]);
    });
});

describe('запрос применения', () => {
    it('значение, срок, дата и исключения из предпросмотра', () => {
        expect(
            planCommonNormRequest(
                { ...DRAFT, value: '2,5' },
                'presentations_done',
                [31, 77],
                PREVIEW,
            ),
        ).toEqual({
            request: {
                code: 'presentations_done',
                periodUnit: 'day',
                value: 2.5,
                validFrom: '2026-12-01',
                keepUserIds: [31],
            },
        });
    });

    it('неверное значение или дата — текст ошибки без запроса', () => {
        const T = PLANS_BY_DAY_TEXT.add;
        expect(
            planCommonNormRequest({ ...DRAFT, value: '-1' }, 'p', [], PREVIEW),
        ).toEqual({ error: T.badValue });
        expect(
            planCommonNormRequest({ ...DRAFT, validFrom: '' }, 'p', [], PREVIEW),
        ).toEqual({ error: T.badDate });
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '1999-12-01' },
                'p',
                [],
                PREVIEW,
            ),
        ).toEqual({ error: T.badDateRange });
    });

    it('предпросмотра нет или он на другую дату — «дождитесь проверки»', () => {
        expect(planCommonNormRequest(DRAFT, 'p', [], null)).toEqual({
            error: PLAN_COMMON_NORM_TEXT.previewPending,
        });
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '2026-11-01' },
                'p',
                [],
                PREVIEW,
            ),
        ).toEqual({ error: PLAN_COMMON_NORM_TEXT.previewPending });
    });
});
