import type { PlanNorm } from '../model/plans-by-day.types';
import { PLAN_NORM_STATUS, PLAN_NORMS_BEGINNING } from './plans-by-day.consts';
import {
    PLAN_NORM_STATUS_LABELS,
    PLAN_NORM_UNIT_LABELS,
    PLANS_BY_DAY_TEXT,
} from './plans-by-day.texts';

/**
 * Нормы планов для экрана: версии одной нормы (показатель × сотрудник или
 * «для всех») — группой; в строке — действующая версия (или личная,
 * перекрытая общей нормой) и ближайшая будущая, по клику — вся история.
 */

export interface PlanNormGroupView {
    key: string;
    code: string;
    /** null — норма «для всех». */
    userId: number | null;
    /** Действующая версия; нет — норма ещё не началась или перекрыта. */
    active: PlanNorm | null;
    /**
     * Личная версия, которая действовала бы, но сегодня её перекрывает
     * общая норма показателя, начавшая действовать позже.
     */
    overridden: PlanNorm | null;
    /** Ближайшая будущая версия. */
    next: PlanNorm | null;
    /** Все версии, новые сверху. */
    versions: PlanNorm[];
}

const groupKey = (norm: Pick<PlanNorm, 'code' | 'userId'>): string =>
    `${norm.code}:${norm.userId ?? 'all'}`;

const byValidFromDesc = (a: PlanNorm, b: PlanNorm): number =>
    b.validFrom.localeCompare(a.validFrom);

/**
 * Группы норм в порядке показателей каталога; внутри показателя сначала
 * «для всех», затем личные по id сотрудника.
 */
export const groupPlanNorms = (
    norms: readonly PlanNorm[],
    codeOrder: readonly string[],
): PlanNormGroupView[] => {
    const groups = new Map<string, PlanNorm[]>();
    norms.forEach(norm => {
        const key = groupKey(norm);
        groups.set(key, [...(groups.get(key) ?? []), norm]);
    });
    const orderOf = (code: string): number => {
        const index = codeOrder.indexOf(code);
        return index < 0 ? codeOrder.length : index;
    };
    return [...groups.entries()]
        .map(([key, list]) => {
            const versions = [...list].sort(byValidFromDesc);
            const first = versions[0] as PlanNorm;
            const future = versions.filter(
                norm => norm.status === PLAN_NORM_STATUS.future,
            );
            return {
                key,
                code: first.code,
                userId: first.userId,
                active:
                    versions.find(
                        norm => norm.status === PLAN_NORM_STATUS.active,
                    ) ?? null,
                overridden:
                    versions.find(
                        norm => norm.status === PLAN_NORM_STATUS.overridden,
                    ) ?? null,
                next: future[future.length - 1] ?? null,
                versions,
            };
        })
        .sort(
            (a, b) =>
                orderOf(a.code) - orderOf(b.code) ||
                (a.userId ?? 0) - (b.userId ?? 0),
        );
};

/** Версия перенесена из полей пользователя: действует «всегда». */
export const isBeginningNorm = (norm: Pick<PlanNorm, 'validFrom'>): boolean =>
    norm.validFrom === PLAN_NORMS_BEGINNING;

/**
 * Менять нормы группы может тот, кто вправе: личные (сервер отдаёт только
 * своих сотрудников) — да; «для всех» — только при периметре на всех
 * сотрудников продаж (allowCommon), иначе сервер откажет.
 */
export const canEditNormGroup = (
    group: Pick<PlanNormGroupView, 'userId'>,
    allowCommon: boolean,
): boolean => group.userId !== null || allowCommon;

/**
 * Подпись состояния версии: перекрытая — «перекрыта общей нормой с
 * 17.12.2026» (без даты от прежнего сервера — без неё), будущая — «с
 * 01.01.2027 — будущая», остальные — по справочнику.
 */
export const normStatusText = (
    norm: Pick<PlanNorm, 'status' | 'overriddenFrom' | 'validFrom'>,
): string => {
    if (norm.status === PLAN_NORM_STATUS.overridden && norm.overriddenFrom) {
        return PLANS_BY_DAY_TEXT.norms.overriddenBy(
            formatPlanDay(norm.overriddenFrom),
        );
    }
    if (norm.status === PLAN_NORM_STATUS.future) {
        return PLANS_BY_DAY_TEXT.norms.futureFrom(
            formatPlanDay(norm.validFrom),
        );
    }
    return PLAN_NORM_STATUS_LABELS[norm.status];
};

/** Значение нормы со сроком: «2 в день», «30 в месяц». */
export const normValueText = (
    norm: Pick<PlanNorm, 'value' | 'periodUnit'>,
): string =>
    `${formatPlanNumber(norm.value)} ${PLAN_NORM_UNIT_LABELS[norm.periodUnit]}`;

/**
 * «Действует с» в строке нормы: «всегда» или дата действующей версии;
 * перекрытая общей нормой — «перекрыта общей нормой с …»; не началась — «—».
 */
export const normSinceText = (
    group: Pick<PlanNormGroupView, 'active' | 'overridden'>,
): string => {
    if (group.active) {
        return isBeginningNorm(group.active)
            ? PLANS_BY_DAY_TEXT.norms.always
            : formatPlanDay(group.active.validFrom);
    }
    return group.overridden ? normStatusText(group.overridden) : '—';
};

/** Удалить можно только версию, которая ещё не началась. */
export const canDeleteNorm = (norm: Pick<PlanNorm, 'status'>): boolean =>
    norm.status === PLAN_NORM_STATUS.future;

/** День YYYY-MM-DD → «01.12.2026». */
export const formatPlanDay = (day: string): string => {
    const [year, month, date] = day.split('-');
    return year && month && date ? `${date}.${month}.${year}` : day;
};

/** Число нормы или плана для показа: до сотых, без лишних нулей. */
export const formatPlanNumber = (value: number): string =>
    (Math.round(value * 100) / 100).toLocaleString('ru-RU', {
        maximumFractionDigits: 2,
    });
