import type {
    PlanCommonNormPreview,
    PlanCommonNormRequest,
    PlanNorm,
    PlanNormUnit,
} from '../model/plans-by-day.types';
import { isPlanDay, parsePlanValue } from './plan-limits.util';
import {
    PLAN_COMMON_NORM_DAY_MIN,
    PLAN_COMMON_NORM_DEFAULT_UNIT,
    PLAN_NORM_STATUS,
} from './plans-by-day.consts';
import { PLAN_LIMITS } from './plans-by-day.limits';
import { PLAN_COMMON_NORM_TEXT } from './plan-norms-now.texts';
import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/**
 * Форма «Одна норма для всех»: черновик, отметки в предпросмотре
 * (оставить исключением, удалить будущую) и запрос применения с тем, что
 * показал предпросмотр, — сервер сверит. Пределы — как у новой нормы
 * (бэк: 400). Чистые функции.
 */

/** Черновик — как набрано. */
export interface PlanCommonNormDraft {
    value: string;
    unit: PlanNormUnit;
    validFrom: string;
}

/** Значение и срок, с которыми открыть форму (у всех одинаковая норма). */
export interface PlanCommonNormInitial {
    value: number;
    unit: PlanNormUnit;
}

/** 1-е число месяца дня YYYY-MM-DD. */
export const firstDayOfMonth = (day: string): string => `${day.slice(0, 7)}-01`;

/**
 * Черновик по умолчанию: срок «в день» (переход на нормы по дням) или
 * значение и срок из подсказки, действует с 1-го числа текущего месяца
 * портала — весь месяц по новой норме.
 */
export const initialCommonNormDraft = (
    today: string,
    initial?: PlanCommonNormInitial,
): PlanCommonNormDraft => ({
    value: initial ? String(initial.value) : '',
    unit: initial?.unit ?? PLAN_COMMON_NORM_DEFAULT_UNIT,
    validFrom: firstDayOfMonth(today),
});

/** Дата, с которой общая норма может кого-то заменить (позже «всегда»). */
export const isCommonNormDay = (day: string): boolean =>
    isPlanDay(day) && day >= PLAN_COMMON_NORM_DAY_MIN;

/** «Всегда» и раньше (дата сама по себе верная) — текст; иначе null. */
export const commonNormDateError = (day: string): string | null =>
    isPlanDay(day) && !isCommonNormDay(day)
        ? PLAN_COMMON_NORM_TEXT.beginningDate
        : null;

/** Строка предпросмотра: сотрудник и его личная норма. */
export interface PlanCommonNormReplacedRow {
    userId: number;
    norm: PlanNorm;
}

/** Строка «останутся своими»: будущую можно отметить «удалить». */
export interface PlanCommonNormStayRow extends PlanCommonNormReplacedRow {
    canRemove: boolean;
}

/** Только личные нормы (у них есть сотрудник). */
const personalRows = (
    norms: readonly PlanNorm[],
): PlanCommonNormReplacedRow[] =>
    norms.flatMap(norm =>
        norm.userId === null ? [] : [{ userId: norm.userId, norm }],
    );

/** Строки «заменит» — только личные нормы. */
export const replacedRows = (
    preview: Pick<PlanCommonNormPreview, 'replaced'>,
): PlanCommonNormReplacedRow[] => personalRows(preview.replaced);

/** Строки «останутся своими»; удалить можно только будущую. */
export const stayRows = (
    preview: Pick<PlanCommonNormPreview, 'staysPersonal'>,
): PlanCommonNormStayRow[] =>
    personalRows(preview.staysPersonal).map(row => ({
        ...row,
        canRemove: row.norm.status === PLAN_NORM_STATUS.future,
    }));

/** Отметить или снять (исключение, удаление будущей). */
export const toggleItem = <T>(items: readonly T[], item: T): T[] =>
    items.includes(item)
        ? items.filter(current => current !== item)
        : [...items, item];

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

/** Удаляемые — только будущие из «останутся своими» этого предпросмотра. */
export const removedInPreview = (
    remove: readonly string[],
    preview: PlanCommonNormPreview | null,
): string[] => {
    if (!preview) return [];
    const removable = new Set(
        stayRows(preview)
            .filter(row => row.canRemove)
            .map(row => row.norm.id),
    );
    return remove.filter(id => removable.has(id));
};

/** Отметки человека в предпросмотре. */
export interface PlanCommonNormMarks {
    /** Кому оставить свою норму исключением. */
    keep: readonly number[];
    /** Какие будущие личные удалить. */
    remove: readonly string[];
}

/**
 * Черновик → запрос «одной нормы для всех»; неверное значение или дата —
 * текст ошибки. Предпросмотр должен быть на ту же дату (что сделает
 * норма — человек видел); отметки — только из него; что он показал,
 * уходит на сервер для сверки.
 */
export const planCommonNormRequest = (
    draft: PlanCommonNormDraft,
    code: string,
    marks: PlanCommonNormMarks,
    preview: PlanCommonNormPreview | null,
): { request: PlanCommonNormRequest } | { error: string } => {
    const T = PLANS_BY_DAY_TEXT.add;
    const value = parsePlanValue(draft.value, PLAN_LIMITS.normValueMax);
    if (value === null) return { error: T.badValue };
    if (draft.validFrom.trim() === '') return { error: T.badDate };
    if (!isPlanDay(draft.validFrom)) return { error: T.badDateRange };
    const dateError = commonNormDateError(draft.validFrom);
    if (dateError) return { error: dateError };
    if (!preview || preview.validFrom !== draft.validFrom) {
        return { error: PLAN_COMMON_NORM_TEXT.previewPending };
    }
    return {
        request: {
            code,
            periodUnit: draft.unit,
            value,
            validFrom: draft.validFrom,
            keepUserIds: keptInPreview(marks.keep, preview),
            expectedReplacedIds: preview.replaced.map(norm => norm.id),
            expectedStaysIds: preview.staysPersonal.map(norm => norm.id),
            deleteFutureIds: removedInPreview(marks.remove, preview),
        },
    };
};
