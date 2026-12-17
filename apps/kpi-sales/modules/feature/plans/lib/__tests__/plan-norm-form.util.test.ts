import { describe, expect, it } from 'vitest';
import {
    initialNormDraft,
    planNormAddedText,
    planNormRequest,
    type PlanNormFormDraft,
} from '../plan-norm-form.util';
import { planMirrorRunResult } from '../plan-mirror.util';
import { canEditNormGroup } from '../plan-norms-view.util';
import { PLAN_LIMITS } from '../plans-by-day.limits';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Новая норма «кому»: всем (только тому, кто видит всех сотрудников
 * продаж), одному или сразу нескольким сотрудникам. Один уходит в
 * `userId` (его понимает и прежний сервер), несколько — в `userIds`,
 * «все» — без того и другого. Никого не выбрали или больше 500 — текст
 * ошибки, запроса нет.
 */

const T = PLANS_BY_DAY_TEXT.add;

const draft = (patch: Partial<PlanNormFormDraft>): PlanNormFormDraft => ({
    code: 'calls_done',
    recipients: 'all',
    userIds: [],
    value: '10',
    unit: 'month',
    validFrom: '2026-12-16',
    ...patch,
});

const selected = (userIds: string[]): PlanNormFormDraft =>
    draft({ recipients: 'selected', userIds });

/** Bitrix id строками: 1, 2, … count. */
const ids = (count: number): string[] =>
    Array.from({ length: count }, (_, index) => String(index + 1));

describe('черновик новой нормы по умолчанию', () => {
    it('с правом на «для всех» — «все»; без — выбор сотрудников, пока никого', () => {
        expect(
            initialNormDraft([{ code: 'calls_done' }], true, '2026-12-17'),
        ).toEqual({
            code: 'calls_done',
            recipients: 'all',
            userIds: [],
            value: '',
            unit: 'month',
            validFrom: '2026-12-17',
        });
        expect(initialNormDraft([], false, '2026-12-17')).toMatchObject({
            code: '',
            recipients: 'selected',
            userIds: [],
        });
    });
});

describe('planNormRequest — «кому»', () => {
    it('«все» с правом — без userId и userIds', () => {
        const parsed = planNormRequest(draft({}), true);
        expect(parsed).toEqual({
            request: {
                code: 'calls_done',
                value: 10,
                periodUnit: 'month',
                validFrom: '2026-12-16',
            },
        });
    });

    it('«все» без права — не уходит, текст кто задаёт такую норму', () => {
        expect(planNormRequest(draft({}), false)).toEqual({
            error: T.commonForbidden,
        });
    });

    it('один сотрудник — userId при любом праве', () => {
        [true, false].forEach(allowCommon => {
            const parsed = planNormRequest(selected(['31']), allowCommon);
            expect(parsed).toMatchObject({ request: { userId: 31 } });
            expect(parsed).not.toHaveProperty('request.userIds');
        });
    });

    it('несколько — userIds в порядке выбора, без повторов и без userId', () => {
        const parsed = planNormRequest(selected(['31', '25', '31', '7']));
        expect(parsed).toMatchObject({ request: { userIds: [31, 25, 7] } });
        expect(parsed).not.toHaveProperty('request.userId');
    });

    it('двое одинаковых — один сотрудник, userId', () => {
        expect(planNormRequest(selected(['25', '25']))).toMatchObject({
            request: { userId: 25 },
        });
    });

    it('никого не выбрали — просим выбрать сотрудников, не норма «для всех»', () => {
        expect(planNormRequest(selected([]), true)).toEqual({
            error: 'Выберите сотрудников, которым задаёте норму.',
        });
    });

    it('неверный id в выборе — тот же текст, запроса нет', () => {
        [[''], ['0'], ['-3'], ['abc'], ['2.5'], ['25', 'x']].forEach(
            userIds => {
                expect(planNormRequest(selected(userIds))).toEqual({
                    error: T.badEmployee,
                });
            },
        );
    });

    it('предел сервера — 500 сотрудников за раз', () => {
        expect(PLAN_LIMITS.normUsersMax).toBe(500);
        const max = planNormRequest(selected(ids(500)));
        expect('request' in max ? max.request.userIds : []).toHaveLength(500);
        expect(planNormRequest(selected(ids(501)))).toEqual({
            error: T.tooManyEmployees,
        });
        expect(T.tooManyEmployees).toContain('500');
    });

    it('значение проверяется раньше выбора', () => {
        expect(planNormRequest({ ...selected([]), value: '' }, true)).toEqual({
            error: T.badValue,
        });
    });
});

describe('итог добавления словами', () => {
    const request = {
        code: 'calls_done',
        value: 10,
        periodUnit: 'month' as const,
        validFrom: '2026-12-16',
    };

    it('несколько — «Норма добавлена N сотрудникам.»', () => {
        expect(
            planNormAddedText({ ...request, userIds: [1, 2, 3, 4, 5] }),
        ).toBe('Норма добавлена 5 сотрудникам.');
        expect(planNormAddedText({ ...request, userIds: [25, 31] })).toBe(
            'Норма добавлена 2 сотрудникам.',
        );
    });

    it('один — «сотруднику»; 21 — «сотруднику», 11 — «сотрудникам»', () => {
        expect(planNormAddedText({ ...request, userId: 25 })).toBe(
            'Норма добавлена 1 сотруднику.',
        );
        expect(
            planNormAddedText({ ...request, userIds: ids(21).map(Number) }),
        ).toBe('Норма добавлена 21 сотруднику.');
        expect(
            planNormAddedText({ ...request, userIds: ids(11).map(Number) }),
        ).toBe('Норма добавлена 11 сотрудникам.');
    });

    it('«для всех» — свой текст', () => {
        expect(planNormAddedText(request)).toBe(
            'Норма для всех сотрудников добавлена.',
        );
    });
});

describe('удаление будущих версий нормы', () => {
    it('личные — да; «для всех» — только с правом на такую норму', () => {
        expect(canEditNormGroup({ userId: 25 }, false)).toBe(true);
        expect(canEditNormGroup({ userId: null }, true)).toBe(true);
        expect(canEditNormGroup({ userId: null }, false)).toBe(false);
    });
});

describe('«Записать планы в поля сейчас» — итог словами', () => {
    it('поставлено — обновятся за несколько минут', () => {
        expect(planMirrorRunResult(true)).toEqual({
            tone: 'success',
            text: 'Поставлено, поля обновятся в течение нескольких минут.',
        });
    });

    it('очередь недоступна — обновятся ночью', () => {
        expect(planMirrorRunResult(false)).toEqual({
            tone: 'warning',
            text: PLANS_BY_DAY_TEXT.mirror.notQueued,
        });
    });
});
