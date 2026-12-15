import type {
    PlanNormAddRequest,
    PlanNormUnit,
} from '../model/plans-by-day.types';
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

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Черновик → запрос добавления нормы; неверное значение или дата — текст
 * ошибки для человека. Значение — число от нуля (запятая — как точка).
 */
export const planNormRequest = (
    draft: PlanNormFormDraft,
): { request: PlanNormAddRequest } | { error: string } => {
    const T = PLANS_BY_DAY_TEXT.add;
    const value = Number(draft.value.trim().replace(',', '.'));
    if (draft.value.trim() === '' || !Number.isFinite(value) || value < 0) {
        return { error: T.badValue };
    }
    if (!DAY_PATTERN.test(draft.validFrom)) return { error: T.badDate };
    const userId =
        draft.employee === PLAN_NORM_ALL_EMPLOYEES
            ? null
            : Number(draft.employee);
    return {
        request: {
            code: draft.code,
            userId: userId !== null && userId > 0 ? userId : null,
            value: Math.round(value * 100) / 100,
            periodUnit: draft.unit,
            validFrom: draft.validFrom,
        },
    };
};
