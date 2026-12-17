import { describe, expect, it } from 'vitest';
import type {
    PlanCommonNormPreview,
    PlanNorm,
} from '../../model/plans-by-day.types';
import {
    commonNormDateError,
    firstDayOfMonth,
    initialCommonNormDraft,
    isCommonNormDay,
    keptInPreview,
    planCommonNormRequest,
    removedInPreview,
    replacedRows,
    stayRows,
    toggleItem,
} from '../plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../plan-norms-now.texts';
import { PLAN_COMMON_NORM_DAY_MIN } from '../plans-by-day.consts';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Форма «Одна норма для всех»: по умолчанию — «в день» с 1-го числа
 * месяца портала (или значение и срок подсказки); дата — позже «всегда»;
 * исключения и удаление будущих — только из предпросмотра на ту же дату;
 * что показал предпросмотр, уходит на сервер для сверки.
 */

const norm = (
    userId: number | null,
    patch: Partial<PlanNorm> = {},
): PlanNorm => ({
    id: `n-${userId ?? 'all'}`,
    userId,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

const SAME_DAY = norm(40, {
    id: 'same-40',
    validFrom: '2026-12-01',
    status: 'active',
});
const FUTURE = norm(31, {
    id: 'future-31',
    validFrom: '2027-02-01',
    status: 'future',
});

const PREVIEW: PlanCommonNormPreview = {
    validFrom: '2026-12-01',
    replaced: [norm(25), norm(31)],
    othersReplaced: 0,
    staysPersonal: [SAME_DAY, FUTURE],
    newPlanUserIds: [50],
};

const DRAFT = { value: '2', unit: 'day' as const, validFrom: '2026-12-01' };
const NO_MARKS = { keep: [], remove: [] };

describe('черновик по умолчанию', () => {
    it('с 1-го числа текущего месяца портала, срок — в день, значение пустое', () => {
        expect(firstDayOfMonth('2026-12-17')).toBe('2026-12-01');
        expect(initialCommonNormDraft('2026-12-17')).toEqual({
            value: '',
            unit: 'day',
            validFrom: '2026-12-01',
        });
    });

    it('из подсказки «у всех одинаково» — её значение и срок, дата — 1-е число текущего месяца', () => {
        expect(
            initialCommonNormDraft('2026-12-17', { value: 30, unit: 'month' }),
        ).toEqual({ value: '30', unit: 'month', validFrom: '2026-12-01' });
        expect(
            initialCommonNormDraft('2026-12-17', { value: 1.5, unit: 'day' })
                .value,
        ).toBe('1.5');
    });
});

describe('дата общей нормы', () => {
    it('«всегда» (01.01.2000) — нельзя, с текстом почему; со 02.01.2000 — можно', () => {
        expect(PLAN_COMMON_NORM_DAY_MIN).toBe('2000-01-02');
        expect(isCommonNormDay('2000-01-01')).toBe(false);
        expect(isCommonNormDay('2000-01-02')).toBe(true);
        expect(commonNormDateError('2000-01-01')).toBe(
            PLAN_COMMON_NORM_TEXT.beginningDate,
        );
        expect(commonNormDateError('2026-12-01')).toBeNull();
        // Неполная дата — не эта ошибка (её покажет проверка формата).
        expect(commonNormDateError('2026-12')).toBeNull();
    });
});

describe('отметки в предпросмотре', () => {
    it('галочка ставится и снимается', () => {
        expect(toggleItem([], 25)).toEqual([25]);
        expect(toggleItem([25, 31], 25)).toEqual([31]);
        expect(toggleItem(['a'], 'b')).toEqual(['a', 'b']);
    });

    it('исключения уходят только те, кто есть в предпросмотре (дату сменили — прежние отметки не уходят)', () => {
        expect(keptInPreview([25, 77], PREVIEW)).toEqual([25]);
        expect(keptInPreview([25], null)).toEqual([]);
    });

    it('строки «заменит» — только личные нормы', () => {
        expect(
            replacedRows({ replaced: [norm(null), norm(25)] }).map(
                row => row.userId,
            ),
        ).toEqual([25]);
    });

    it('«останутся своими»: удалить можно только будущую', () => {
        expect(
            stayRows(PREVIEW).map(row => [row.norm.id, row.canRemove]),
        ).toEqual([
            ['same-40', false],
            ['future-31', true],
        ]);
    });

    it('удаляются только будущие из этого предпросмотра', () => {
        expect(
            removedInPreview(['future-31', 'same-40', 'gone'], PREVIEW),
        ).toEqual(['future-31']);
        expect(removedInPreview(['future-31'], null)).toEqual([]);
    });
});

describe('запрос применения', () => {
    it('значение, срок, дата, отметки из предпросмотра и что он показал (для сверки сервером)', () => {
        expect(
            planCommonNormRequest(
                { ...DRAFT, value: '2,5' },
                'presentations_done',
                { keep: [31, 77], remove: ['future-31', 'same-40'] },
                PREVIEW,
            ),
        ).toEqual({
            request: {
                code: 'presentations_done',
                periodUnit: 'day',
                value: 2.5,
                validFrom: '2026-12-01',
                keepUserIds: [31],
                expectedReplacedIds: ['n-25', 'n-31'],
                expectedStaysIds: ['same-40', 'future-31'],
                deleteFutureIds: ['future-31'],
            },
        });
    });

    it('неверное значение или дата — текст ошибки без запроса', () => {
        const T = PLANS_BY_DAY_TEXT.add;
        expect(
            planCommonNormRequest(
                { ...DRAFT, value: '-1' },
                'p',
                NO_MARKS,
                PREVIEW,
            ),
        ).toEqual({ error: T.badValue });
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '' },
                'p',
                NO_MARKS,
                PREVIEW,
            ),
        ).toEqual({ error: T.badDate });
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '1999-12-01' },
                'p',
                NO_MARKS,
                PREVIEW,
            ),
        ).toEqual({ error: T.badDateRange });
    });

    it('дата «всегда» — текст почему, без запроса', () => {
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '2000-01-01' },
                'p',
                NO_MARKS,
                { ...PREVIEW, validFrom: '2000-01-01' },
            ),
        ).toEqual({ error: PLAN_COMMON_NORM_TEXT.beginningDate });
    });

    it('предпросмотра нет или он на другую дату — «дождитесь проверки»', () => {
        expect(planCommonNormRequest(DRAFT, 'p', NO_MARKS, null)).toEqual({
            error: PLAN_COMMON_NORM_TEXT.previewPending,
        });
        expect(
            planCommonNormRequest(
                { ...DRAFT, validFrom: '2026-11-01' },
                'p',
                NO_MARKS,
                PREVIEW,
            ),
        ).toEqual({ error: PLAN_COMMON_NORM_TEXT.previewPending });
    });
});
