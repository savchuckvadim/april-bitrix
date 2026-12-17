import type { PlanNormAddRequest } from '../model/plans-by-day.types';
import {
    PLAN_NORM_RECIPIENTS,
    type PlanNormRecipients,
} from './plans-by-day.consts';
import { PLAN_LIMITS } from './plans-by-day.limits';
import {
    PLAN_NORM_RECIPIENTS_LABELS,
    PLANS_BY_DAY_TEXT,
} from './plans-by-day.texts';

/**
 * «Кому» новой нормы: все сотрудники или выбранные. Выбранные хранятся
 * Bitrix id строками — как значения списка с поиском; в запрос уходят
 * числами.
 */

/** Пункт выбора: Bitrix id строкой и имя. */
export interface PlanNormEmployeeOption {
    value: string;
    label: string;
}

/** Часть запроса «кому»: один, несколько или никто (норма «для всех»). */
export type PlanNormRecipientsPart = Pick<
    PlanNormAddRequest,
    'userId' | 'userIds'
>;

const T = PLANS_BY_DAY_TEXT.add;

/** «Кому» по умолчанию: «все», если норму для всех задавать можно, иначе выбор сотрудников. */
export const defaultNormRecipients = (
    allowCommon: boolean,
): PlanNormRecipients =>
    allowCommon ? PLAN_NORM_RECIPIENTS.all : PLAN_NORM_RECIPIENTS.selected;

/**
 * «Кому» с учётом права: без права на норму «для всех» — всегда выбор
 * сотрудников (право могло прийти позже, чем открылась форма).
 */
export const effectiveNormRecipients = (
    recipients: PlanNormRecipients,
    allowCommon: boolean,
): PlanNormRecipients =>
    allowCommon ? recipients : PLAN_NORM_RECIPIENTS.selected;

/** Переключатель «кому»: все или выбранные. */
export const normRecipientsOptions = (): { value: string; label: string }[] =>
    Object.values(PLAN_NORM_RECIPIENTS).map(value => ({
        value,
        label: PLAN_NORM_RECIPIENTS_LABELS[value],
    }));

/** Строка переключателя → режим «кому»; чужая строка — null. */
export const parseNormRecipients = (value: string): PlanNormRecipients | null =>
    Object.values(PLAN_NORM_RECIPIENTS).find(item => item === value) ?? null;

/** Сотрудники периметра → пункты списка с поиском. */
export const normEmployeeOptions = (
    employees: readonly { userId: number; name: string }[],
): PlanNormEmployeeOption[] =>
    employees.map(employee => ({
        value: String(employee.userId),
        label: employee.name,
    }));

/** Убрать сотрудника из выбранных. */
export const withoutNormEmployee = (
    selected: readonly string[],
    userId: string,
): string[] => selected.filter(id => id !== userId);

/**
 * «Выбрать всех из списка»: уже выбранные остаются на своих местах,
 * остальные из списка — следом, в порядке списка.
 */
export const withAllNormEmployees = (
    selected: readonly string[],
    options: readonly PlanNormEmployeeOption[],
): string[] => {
    const chosen = new Set(selected);
    return [
        ...selected,
        ...options
            .map(option => option.value)
            .filter(value => !chosen.has(value)),
    ];
};

/** Все из списка уже выбраны (или список пуст) — «выбрать всех» не нужно. */
export const allNormEmployeesSelected = (
    selected: readonly string[],
    options: readonly PlanNormEmployeeOption[],
): boolean => {
    const chosen = new Set(selected);
    return options.every(option => chosen.has(option.value));
};

/**
 * Выбранные — для показа списком: имя из списка сотрудников; кого в нём
 * нет (ушёл из структуры) — «Сотрудник №id».
 */
export const selectedNormEmployees = (
    selected: readonly string[],
    options: readonly PlanNormEmployeeOption[],
): PlanNormEmployeeOption[] => {
    const names = new Map(options.map(option => [option.value, option.label]));
    return selected.map(value => ({
        value,
        label:
            names.get(value) ??
            PLANS_BY_DAY_TEXT.norms.unknownEmployee(Number(value)),
    }));
};

/**
 * «Кому» → часть запроса или текст ошибки. «Все» — без сотрудников, и
 * только если такую норму можно задавать (иначе сервер откажет). Выбранные
 * — уникальные целые id > 0: никого — просим выбрать, больше 500 — предел
 * сервера. Один сотрудник уходит в `userId` — его понимает и прежняя
 * версия сервера; несколько — в `userIds`.
 */
export const planNormRecipientsPart = (
    recipients: PlanNormRecipients,
    selected: readonly string[],
    allowCommon: boolean,
): { part: PlanNormRecipientsPart } | { error: string } => {
    if (recipients === PLAN_NORM_RECIPIENTS.all) {
        return allowCommon ? { part: {} } : { error: T.commonForbidden };
    }
    const ids = selected.map(Number);
    if (!ids.length || ids.some(id => !Number.isInteger(id) || id <= 0)) {
        return { error: T.badEmployee };
    }
    const userIds = [...new Set(ids)];
    if (userIds.length > PLAN_LIMITS.normUsersMax) {
        return { error: T.tooManyEmployees };
    }
    const [only] = userIds;
    return {
        part:
            userIds.length === 1 && only !== undefined
                ? { userId: only }
                : { userIds },
    };
};
