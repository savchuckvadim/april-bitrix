import type {
    PlanNorm,
    PlanNormsList,
    PlanNormUnit,
} from '../model/plans-by-day.types';
import {
    PLAN_COMMON_NORM_SUGGEST_MIN,
    PLAN_NORM_ACTING_SOURCE,
} from './plans-by-day.consts';

/**
 * Подсказка «сделать одной нормой для всех»: вместо свёртки при переносе
 * полей (она меняла прошлое сотрудникам с пустым полем) — человек сам
 * переводит одинаковые личные нормы на общую с выбранной даты. Чистые
 * функции.
 */

/** У всех одна и та же личная норма: сколько их, значение и срок. */
export interface PlanCommonNormSuggestion {
    count: number;
    value: number;
    unit: PlanNormUnit;
}

/**
 * По показателю у ВСЕХ сотрудников из acting (продажи периметра)
 * сегодня действует своя личная норма с одним значением и сроком: общей
 * ни у кого нет, без нормы — никого, и их хотя бы двое. Прежний сервер
 * acting не присылает — подсказки нет.
 */
export const commonNormSuggestion = (
    list: Pick<PlanNormsList, 'norms' | 'acting'>,
    code: string,
): PlanCommonNormSuggestion | null => {
    const rows = (list.acting ?? []).filter(item => item.code === code);
    if (rows.length < PLAN_COMMON_NORM_SUGGEST_MIN) return null;
    const byId = new Map(list.norms.map(norm => [norm.id, norm]));
    const norms: PlanNorm[] = [];
    for (const row of rows) {
        const norm =
            row.source === PLAN_NORM_ACTING_SOURCE.personal && row.normId
                ? byId.get(row.normId)
                : undefined;
        if (!norm) return null;
        norms.push(norm);
    }
    const [first] = norms;
    if (!first) return null;
    const same = norms.every(
        norm =>
            norm.value === first.value && norm.periodUnit === first.periodUnit,
    );
    return same
        ? { count: rows.length, value: first.value, unit: first.periodUnit }
        : null;
};
