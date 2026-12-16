import { describe, expect, it } from 'vitest';
import {
    PLAN_NORM_ALL_EMPLOYEES,
    defaultNormEmployee,
    normEmployeeOptions,
    planNormRequest,
    type PlanNormFormDraft,
} from '../plan-norm-form.util';
import { planMirrorRunResult } from '../plan-mirror.util';
import { canEditNormGroup } from '../plan-norms-view.util';
import { PLANS_BY_DAY_TEXT } from '../plans-by-day.texts';

/*
 * Норма «для всех» — только тому, кто видит всех сотрудников продаж:
 * остальным её нет в выборе «кому», она не уходит на сервер, а будущие
 * версии такой нормы им не удалить.
 */

const EMPLOYEES = [
    { userId: 25, name: 'Анна' },
    { userId: 31, name: 'Борис' },
];

const draft = (patch: Partial<PlanNormFormDraft>): PlanNormFormDraft => ({
    code: 'calls_done',
    employee: PLAN_NORM_ALL_EMPLOYEES,
    value: '10',
    unit: 'month',
    validFrom: '2026-12-16',
    ...patch,
});

describe('выбор «кому» в новой норме', () => {
    it('с правом на «для всех» — первым пунктом «Все сотрудники» и он по умолчанию', () => {
        expect(normEmployeeOptions(true, EMPLOYEES)).toEqual([
            {
                value: PLAN_NORM_ALL_EMPLOYEES,
                label: PLANS_BY_DAY_TEXT.norms.allEmployees,
            },
            { value: '25', label: 'Анна' },
            { value: '31', label: 'Борис' },
        ]);
        expect(defaultNormEmployee(true, EMPLOYEES)).toBe(
            PLAN_NORM_ALL_EMPLOYEES,
        );
    });

    it('без права — только сотрудники, по умолчанию первый', () => {
        expect(
            normEmployeeOptions(false, EMPLOYEES).map(item => item.value),
        ).toEqual(['25', '31']);
        expect(defaultNormEmployee(false, EMPLOYEES)).toBe('25');
        expect(defaultNormEmployee(false, [])).toBe('');
    });
});

describe('planNormRequest — «кому»', () => {
    it('«все» без права — не уходит, текст кто задаёт такую норму', () => {
        expect(planNormRequest(draft({}), false)).toEqual({
            error: PLANS_BY_DAY_TEXT.add.commonForbidden,
        });
        expect(planNormRequest(draft({}), true)).toMatchObject({
            request: { userId: null },
        });
    });

    it('сотрудник — его id при любом праве', () => {
        expect(
            planNormRequest(draft({ employee: '31' }), false),
        ).toMatchObject({ request: { userId: 31 } });
    });

    it('пустой или неверный выбор — просим выбрать сотрудника, не норма «для всех»', () => {
        ['', '0', '-3', 'abc', '2.5'].forEach(employee => {
            expect(planNormRequest(draft({ employee }), true)).toEqual({
                error: PLANS_BY_DAY_TEXT.add.badEmployee,
            });
        });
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
