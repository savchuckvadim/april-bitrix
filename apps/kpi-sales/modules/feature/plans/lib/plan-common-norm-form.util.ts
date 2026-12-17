import type {
    PlanCommonNormPreview,
    PlanCommonNormRequest,
    PlanNorm,
    PlanNormUnit,
} from '../model/plans-by-day.types';
import { isPlanDay, parsePlanValue } from './plan-limits.util';
import { PLAN_COMMON_NORM_DEFAULT_UNIT } from './plans-by-day.consts';
import { PLAN_LIMITS } from './plans-by-day.limits';
import { PLAN_COMMON_NORM_TEXT } from './plan-norms-now.texts';
import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/**
 * Форма «Одна норма для всех»: черновик, исключения из предпросмотра и
 * запрос применения. Пределы — как у новой нормы (бэк: 400). Чистые
 * функции.
 */

/** Черновик — как набрано. */
export interface PlanCommonNormDraft {
    value: string;
    unit: PlanNormUnit;
    validFrom: string;
}

/** 1-е число месяца дня YYYY-MM-DD. */
export const firstDayOfMonth = (day: string): string => `${day.slice(0, 7)}-01`;

/**
 * Черновик по умолчанию: срок «в день» (переход на нормы по дням),
 * действует с 1-го числа текущего месяца портала — весь месяц по новой
 * норме.
 */
export const initialCommonNormDraft = (today: string): PlanCommonNormDraft => ({
    value: '',
    unit: PLAN_COMMON_NORM_DEFAULT_UNIT,
    validFrom: firstDayOfMonth(today),
});

/** Строка предпросмотра: сотрудник и его личная норма, которую заменит общая. */
export interface PlanCommonNormReplacedRow {
    userId: number;
    norm: PlanNorm;
}

/** Строки предпросмотра — только личные нормы (у них есть сотрудник). */
export const replacedRows = (
    preview: Pick<PlanCommonNormPreview, 'replaced'>,
): PlanCommonNormReplacedRow[] =>
    preview.replaced.flatMap(norm =>
        norm.userId === null ? [] : [{ userId: norm.userId, norm }],
    );

/** Отметить или снять «оставить исключением». */
export const toggleKeep = (
    keep: readonly number[],
    userId: number,
): number[] =>
    keep.includes(userId)
        ? keep.filter(item => item !== userId)
        : [...keep, userId];

/**
 * Исключения, которые ещё в предпросмотре (дату сменили — отметки у тех,
 * кого общая уже не заменит, не уходят на сервер).
 */
export const keptInPreview = (
    keep: readonly number[],
    preview: PlanCommonNormPreview | null,
): number[] =>
    preview
        ? keep.filter(userId =>
              preview.replaced.some(norm => norm.userId === userId),
          )
        : [];

/**
 * Черновик → запрос «одной нормы для всех»; неверное значение или дата —
 * текст ошибки. Предпросмотр должен быть на ту же дату (кого заменит —
 * человек видел), исключения — только из него.
 */
export const planCommonNormRequest = (
    draft: PlanCommonNormDraft,
    code: string,
    keep: readonly number[],
    preview: PlanCommonNormPreview | null,
): { request: PlanCommonNormRequest } | { error: string } => {
    const T = PLANS_BY_DAY_TEXT.add;
    const value = parsePlanValue(draft.value, PLAN_LIMITS.normValueMax);
    if (value === null) return { error: T.badValue };
    if (draft.validFrom.trim() === '') return { error: T.badDate };
    if (!isPlanDay(draft.validFrom)) return { error: T.badDateRange };
    if (!preview || preview.validFrom !== draft.validFrom) {
        return { error: PLAN_COMMON_NORM_TEXT.previewPending };
    }
    return {
        request: {
            code,
            periodUnit: draft.unit,
            value,
            validFrom: draft.validFrom,
            keepUserIds: keptInPreview(keep, preview),
        },
    };
};
