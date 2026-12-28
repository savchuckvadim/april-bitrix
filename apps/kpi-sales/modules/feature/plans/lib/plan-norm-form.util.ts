import type {
    PlanNormAddRequest,
    PlanNormUnit,
} from '../model/plans-by-day.types';
import { isPlanDay, parsePlanValue } from './plan-limits.util';
import {
    defaultNormRecipients,
    planNormRecipientsPart,
} from './plan-norm-recipients.util';
import {
    PLAN_NORM_DEFAULT_UNIT,
    type PlanNormRecipients,
} from './plans-by-day.consts';
import { PLAN_LIMITS } from './plans-by-day.limits';
import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/** Черновик формы новой нормы — как набрано. */
export interface PlanNormFormDraft {
    code: string;
    /** Кому: всем или выбранным. */
    recipients: PlanNormRecipients;
    /** Выбранные сотрудники — Bitrix id строками (значения списка). */
    userIds: string[];
    value: string;
    unit: PlanNormUnit;
    validFrom: string;
}

/**
 * Черновик по умолчанию: первый показатель, «все», если норму для всех
 * задавать можно (иначе выбор сотрудников — пока никого), срок «в день»,
 * действует с сегодня портала.
 */
export const initialNormDraft = (
    indicators: readonly { code: string }[],
    allowCommon: boolean,
    today: string,
): PlanNormFormDraft => ({
    code: indicators[0]?.code ?? '',
    recipients: defaultNormRecipients(allowCommon),
    userIds: [],
    value: '',
    unit: PLAN_NORM_DEFAULT_UNIT,
    validFrom: today,
});

/**
 * Черновик → запрос добавления нормы; неверное значение, дата или «кому» —
 * текст ошибки для человека. Значение — число от 0 до 2 147 483 647
 * (запятая — как точка), дата — в 2000–2100 годах: пределы бэка, иначе
 * 400. «Кому» — planNormRecipientsPart: норма «для всех» только когда её
 * можно задавать (allowCommon), выбранные — от 1 до 500.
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
    const recipients = planNormRecipientsPart(
        draft.recipients,
        draft.userIds,
        allowCommon,
    );
    if ('error' in recipients) return recipients;
    return {
        request: {
            code: draft.code,
            ...recipients.part,
            value,
            periodUnit: draft.unit,
            validFrom: draft.validFrom,
        },
    };
};

/**
 * Итог добавления словами: «Норма добавлена 5 сотрудникам.», норма «для
 * всех» — своим текстом. Число — сколько сотрудников ушло в запросе (сервер
 * создаёт по версии на каждого).
 */
export const planNormAddedText = (request: PlanNormAddRequest): string => {
    const T = PLANS_BY_DAY_TEXT.add;
    if (request.userIds) return T.added(request.userIds.length);
    return request.userId === undefined ? T.addedCommon : T.added(1);
};
