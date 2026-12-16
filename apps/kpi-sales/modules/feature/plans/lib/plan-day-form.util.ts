import type { PlanDaySaveRequest } from '../model/plans-by-day.types';
import { parsePlanValue, planCommentError } from './plan-limits.util';
import {
    PLAN_DAY_REASONS,
    PLAN_DAY_SHARES,
    type PlanDayReason,
    type PlanDayShare,
} from './plans-by-day.consts';
import { PLAN_LIMITS } from './plans-by-day.limits';
import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/** Значение выбора «причина не указана». */
export const PLAN_DAY_NO_REASON = 'none';

/** Значение переключателя доли дня → доля; чужое — null. */
export const parsePlanDayShare = (value: string): PlanDayShare | null =>
    PLAN_DAY_SHARES.find(share => String(share) === value) ?? null;

/** Значение выбора причины → код причины; «не указана» и чужое — null. */
export const parsePlanDayReason = (value: string): PlanDayReason | null =>
    PLAN_DAY_REASONS.find(reason => reason === value) ?? null;

/** Причина сохраняется только у отсутствия (был весь день — без причины). */
export const reasonForShare = (
    share: PlanDayShare,
    reason: PlanDayReason | null,
): PlanDayReason | null => (share === 1 ? null : reason);

/**
 * Число правки плана из ввода (запятая — как точка), до сотых: от 0 до
 * предела бэка (999 999 999 999,99); иначе — null.
 */
export const parsePlanOverrideValue = (raw: string): number | null =>
    parsePlanValue(raw, PLAN_LIMITS.overrideValueMax);

/** Комментарий: пустой — null, лишние пробелы по краям убраны. */
export const cleanPlanComment = (raw: string): string | null =>
    raw.trim() === '' ? null : raw.trim();

/** Отметка дня без сотрудника и даты — их добавляет окно дня. */
export type PlanDayMarkInput = Omit<PlanDaySaveRequest, 'userId' | 'day'>;

/**
 * Отметка дня из формы: доля, причина (только у отсутствия) и комментарий
 * не длиннее 1000 знаков — иначе текст ошибки, запрос не уходит.
 */
export const planDayMarkRequest = (
    share: PlanDayShare,
    reason: string,
    comment: string,
): { request: PlanDayMarkInput } | { error: string } => {
    const error = planCommentError(
        comment,
        PLAN_LIMITS.dayComment,
        PLANS_BY_DAY_TEXT.day.longDayComment,
    );
    if (error) return { error };
    return {
        request: {
            share,
            reason: reasonForShare(share, parsePlanDayReason(reason)),
            comment: cleanPlanComment(comment),
        },
    };
};

/** Правка плана на день из формы: число и комментарий. */
export interface PlanOverrideInput {
    value: number;
    comment: string | null;
}

/**
 * Правка плана на день из формы: число от 0 до предела бэка и комментарий
 * не длиннее 255 знаков — иначе текст ошибки, запрос не уходит.
 */
export const planOverrideRequest = (
    value: string,
    comment: string,
): { request: PlanOverrideInput } | { error: string } => {
    const T = PLANS_BY_DAY_TEXT.day;
    const parsed = parsePlanOverrideValue(value);
    if (parsed === null) return { error: T.badOverrideValue };
    const error = planCommentError(
        comment,
        PLAN_LIMITS.overrideComment,
        T.longOverrideComment,
    );
    if (error) return { error };
    return { request: { value: parsed, comment: cleanPlanComment(comment) } };
};
