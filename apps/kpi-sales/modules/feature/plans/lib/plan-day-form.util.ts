import {
    PLAN_DAY_REASONS,
    PLAN_DAY_SHARES,
    type PlanDayReason,
    type PlanDayShare,
} from './plans-by-day.consts';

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

/** Число правки плана из ввода (запятая — как точка); не число или < 0 — null. */
export const parsePlanOverrideValue = (raw: string): number | null => {
    const value = Number(raw.trim().replace(',', '.'));
    return raw.trim() !== '' && Number.isFinite(value) && value >= 0
        ? Math.round(value * 100) / 100
        : null;
};

/** Комментарий: пустой — null, лишние пробелы по краям убраны. */
export const cleanPlanComment = (raw: string): string | null =>
    raw.trim() === '' ? null : raw.trim();
