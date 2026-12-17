import type {
    PlanNorm,
    PlanNormActing,
    PlanNormsList,
} from '../model/plans-by-day.types';
import {
    commonNormSuggestion,
    type PlanCommonNormSuggestion,
} from './plan-common-norm-suggest.util';
import { formatPlanDay, isBeginningNorm } from './plan-norms-view.util';
import { PLAN_NORM_ACTING_SOURCE, PLAN_NORM_STATUS } from './plans-by-day.consts';
import {
    PLAN_COMMON_NORM_TEXT,
    PLAN_NORMS_NOW_NAMED_MAX,
    PLAN_NORMS_NOW_TEXT,
} from './plan-norms-now.texts';

/**
 * Основной список норм — только то, что действует сейчас, по показателю:
 * действующая норма «для всех» (одна строка) и под ней — действующие
 * личные исключения (своя личная сегодня важнее общей); нет общей —
 * действующие личные нормы сотрудников. Перекрытые, заменённые и прежние
 * «всегда» — только в истории; будущие версии — короткой строкой. Чистые
 * функции.
 */

export interface PlanNormIndicatorNow {
    code: string;
    /** Действующая норма «для всех»; нет — null. */
    common: PlanNorm | null;
    /** Действующие личные нормы (при общей — исключения), по сотрудникам. */
    personal: PlanNorm[];
    /** Сотрудники продаж без нормы (бывает только без общей нормы). */
    withoutNorm: number[];
    /** Будущие версии показателя — по дате начала, общая первой. */
    future: PlanNorm[];
    /** У всех одна и та же личная норма — предложить одну общую; нет — null. */
    suggestion: PlanCommonNormSuggestion | null;
}

const orderOf = (codeOrder: readonly string[], code: string): number => {
    const index = codeOrder.indexOf(code);
    return index < 0 ? codeOrder.length : index;
};

const byStart = (a: PlanNorm, b: PlanNorm): number =>
    a.validFrom.localeCompare(b.validFrom) ||
    (a.userId ?? 0) - (b.userId ?? 0);

/**
 * Действующие личные нормы показателя: по acting сервера (сотрудники
 * продаж периметра); прежний сервер acting не присылает — личные версии
 * в состоянии «действует».
 */
const actingPersonal = (
    norms: readonly PlanNorm[],
    acting: readonly PlanNormActing[] | undefined,
    code: string,
): PlanNorm[] => {
    if (!acting) {
        return norms
            .filter(
                norm =>
                    norm.code === code &&
                    norm.userId !== null &&
                    norm.status === PLAN_NORM_STATUS.active,
            )
            .sort((a, b) => (a.userId ?? 0) - (b.userId ?? 0));
    }
    const byId = new Map(norms.map(norm => [norm.id, norm]));
    return acting.flatMap(item => {
        if (
            item.code !== code ||
            item.source !== PLAN_NORM_ACTING_SOURCE.personal ||
            item.normId === null
        ) {
            return [];
        }
        const norm = byId.get(item.normId);
        return norm ? [norm] : [];
    });
};

/** Показатели с нормами в порядке каталога — что действует сейчас. */
export const planNormsNow = (
    list: Pick<PlanNormsList, 'norms' | 'acting'>,
    codeOrder: readonly string[],
): PlanNormIndicatorNow[] => {
    const codes = [...new Set(list.norms.map(norm => norm.code))].sort(
        (a, b) => orderOf(codeOrder, a) - orderOf(codeOrder, b),
    );
    return codes.map(code => {
        const ofCode = list.norms.filter(norm => norm.code === code);
        return {
            code,
            common:
                ofCode.find(
                    norm =>
                        norm.userId === null &&
                        norm.status === PLAN_NORM_STATUS.active,
                ) ?? null,
            personal: actingPersonal(list.norms, list.acting, code),
            withoutNorm: (list.acting ?? [])
                .filter(
                    item =>
                        item.code === code &&
                        item.source === PLAN_NORM_ACTING_SOURCE.none,
                )
                .map(item => item.userId),
            future: ofCode
                .filter(norm => norm.status === PLAN_NORM_STATUS.future)
                .sort(byStart),
            suggestion: commonNormSuggestion(list, code),
        };
    });
};

/** С какого дня действует: «всегда» или «с 17.12.2026». */
export const normSinceShort = (norm: Pick<PlanNorm, 'validFrom'>): string =>
    isBeginningNorm(norm)
        ? PLAN_NORMS_NOW_TEXT.always
        : PLAN_NORMS_NOW_TEXT.since(formatPlanDay(norm.validFrom));

/** Первые пять имён через запятую и сколько не названо. */
const firstNames = (
    names: readonly string[],
): { named: string; rest: number } => ({
    named: names.slice(0, PLAN_NORMS_NOW_NAMED_MAX).join(', '),
    rest: names.length - PLAN_NORMS_NOW_NAMED_MAX,
});

/** «Без нормы: Анна, Борис и ещё 3 сотрудника» — первые пять имён. */
export const withoutNormText = (names: readonly string[]): string => {
    const { named, rest } = firstNames(names);
    return PLAN_NORMS_NOW_TEXT.withoutNorm(named, rest);
};

/** «Получат план с 01.12.2026: Анна, Борис и ещё 3 сотрудника». */
export const newPlanText = (date: string, names: readonly string[]): string => {
    const { named, rest } = firstNames(names);
    return PLAN_COMMON_NORM_TEXT.newPlan(date, named, rest);
};

/**
 * Кнопка «Одна норма для всех» и подсказка «сделать одной нормой» — тому,
 * кто вправе задавать норму для всех, и только с сервером, который знает
 * про «что действует сейчас» (acting): прежний не умеет предпросмотр.
 */
export const canApplyCommonNorm = (
    list: Pick<PlanNormsList, 'acting'> | null,
    allowCommon: boolean,
): boolean => allowCommon && list?.acting !== undefined;
