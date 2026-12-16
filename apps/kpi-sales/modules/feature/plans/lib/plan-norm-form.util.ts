import type {
    PlanNormAddRequest,
    PlanNormUnit,
} from '../model/plans-by-day.types';
import { isPlanDay, parsePlanValue } from './plan-limits.util';
import { PLAN_LIMITS } from './plans-by-day.limits';
import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/** Значение выбора «кому» для нормы «для всех». */
export const PLAN_NORM_ALL_EMPLOYEES = 'all';

/** Черновик формы новой нормы — как набрано. */
export interface PlanNormFormDraft {
    code: string;
    /** Bitrix id строкой или «all». */
    employee: string;
    value: string;
    unit: PlanNormUnit;
    validFrom: string;
}

/**
 * «Кому» по умолчанию: «все», если норму для всех задавать можно, иначе
 * первый сотрудник списка (нет сотрудников — пусто, форма попросит выбрать).
 */
export const defaultNormEmployee = (
    allowCommon: boolean,
    employees: readonly { userId: number }[],
): string =>
    allowCommon
        ? PLAN_NORM_ALL_EMPLOYEES
        : String(employees[0]?.userId ?? '');

/** Пункты выбора «кому»: «Все сотрудники» — только если такую норму можно задать. */
export const normEmployeeOptions = (
    allowCommon: boolean,
    employees: readonly { userId: number; name: string }[],
): { value: string; label: string }[] => [
    ...(allowCommon
        ? [
              {
                  value: PLAN_NORM_ALL_EMPLOYEES,
                  label: PLANS_BY_DAY_TEXT.norms.allEmployees,
              },
          ]
        : []),
    ...employees.map(employee => ({
        value: String(employee.userId),
        label: employee.name,
    })),
];

/** Выбор «кому» → Bitrix id или null («для всех»); неверный выбор — undefined. */
const normUserId = (
    employee: string,
    allowCommon: boolean,
): number | null | undefined => {
    if (employee === PLAN_NORM_ALL_EMPLOYEES) {
        return allowCommon ? null : undefined;
    }
    const userId = Number(employee);
    return Number.isInteger(userId) && userId > 0 ? userId : undefined;
};

/**
 * Черновик → запрос добавления нормы; неверное значение, дата или «кому» —
 * текст ошибки для человека. Значение — число от 0 до 2 147 483 647
 * (запятая — как точка), дата — в 2000–2100 годах: пределы бэка, иначе
 * 400. Норма «для всех» — только когда её можно задавать (allowCommon),
 * иначе сервер ответит отказом.
 */
export const planNormRequest = (
    draft: PlanNormFormDraft,
    allowCommon = true,
): { request: PlanNormAddRequest } | { error: string } => {
    const T = PLANS_BY_DAY_TEXT.add;
    const value = parsePlanValue(draft.value, PLAN_LIMITS.normValueMax);
    if (value === null) return { error: T.badValue };
    if (draft.validFrom.trim() === '') return { error: T.badDate };
    if (!isPlanDay(draft.validFrom)) return { error: T.badDateRange };
    const userId = normUserId(draft.employee, allowCommon);
    if (userId === undefined) {
        return {
            error:
                draft.employee === PLAN_NORM_ALL_EMPLOYEES
                    ? T.commonForbidden
                    : T.badEmployee,
        };
    }
    return {
        request: {
            code: draft.code,
            userId,
            value,
            periodUnit: draft.unit,
            validFrom: draft.validFrom,
        },
    };
};
