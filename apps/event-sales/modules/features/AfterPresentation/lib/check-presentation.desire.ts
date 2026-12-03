import {
    buildDesireAnswer,
    parseDesireAnswer,
    PRESENTATION_DESIRE_CHOICES,
    type PresentationDesireChoice,
} from '@workspace/event-sales-flow';

import type { CheckPresentationValue } from '../type/check-presentation-type';
import { PRESENTATION_REPORT_TEXT } from '../data/presentation-report.texts';

/**
 * Пункт «Желание работать с Гарантом»: выбор «Хочу / Не хочу / Не выяснил»
 * и причина.
 *
 * В CRM у пункта одно поле (`op_xvost_desire`) — текст с префиксом выбора.
 * Собирает и разбирает его пакет флоу (`buildDesireAnswer` /
 * `parseDesireAnswer`), тот же код, что у бэка: разъехавшаяся копия молча
 * превратила бы выбор менеджера в «непонятно».
 */

/** Черновик пункта: выбор (ещё не сделан — null) и причина как набрана. */
export interface DesireDraft {
    choice: PresentationDesireChoice | null;
    reason: string;
}

export const EMPTY_DESIRE: DesireDraft = { choice: null, reason: '' };

/**
 * Черновик из значения поля — для повторного открытия формы.
 *
 * Разобрали — выбор и причина. Не разобрали (ответ прежнего «Хвоста» или
 * свободный текст) — текст становится причиной как есть, без выбора:
 * решать за менеджера «хочет или нет» форма не вправе, а терять его слова
 * нельзя.
 */
export const desireDraftFromValue = (
    value: CheckPresentationValue | undefined,
): DesireDraft => {
    if (typeof value !== 'string' || !value.trim()) return EMPTY_DESIRE;
    const parsed = parseDesireAnswer(value);
    if (!parsed) return { choice: null, reason: value.trim() };
    return { choice: parsed.choice, reason: parsed.reason };
};

/**
 * Значение поля из черновика. Выбор сделан — «Хочу — что понравилось:
 * …»; не сделан — причина как есть (старый текст не теряется, но пункт
 * остаётся незаполненным, см. `isDesireAnswered`).
 */
export const composeDesireValue = (draft: DesireDraft): string =>
    draft.choice
        ? buildDesireAnswer(draft.choice, draft.reason)
        : draft.reason.trim();

/**
 * Пункт заполнен, когда выбор сделан: причина к нему необязательна.
 * «Не выяснил» — такой же выбор, он пункт закрывает.
 *
 * Судим по черновику, а не по собранному значению: причина без выбора
 * идёт в значение как есть, и набранное в причину ровно «Хочу» разбор
 * значения принял бы за сделанный выбор. Черновика нет (ответ пришёл
 * мимо формы — синхронизацией ручной правки поля) — его даёт разбор
 * значения (`desireDraftFromValue`).
 */
export const isDesireAnswered = (draft: DesireDraft): boolean =>
    draft.choice !== null;

/**
 * Подписи причины, которые не выводятся из вопроса набора бэка: «почему»
 * одним словом над полем читалось бы обрывком — «Почему не выяснили».
 */
const REASON_LABEL_OVERRIDE: Partial<Record<PresentationDesireChoice, string>> =
    { unknown: PRESENTATION_REPORT_TEXT.desireUnknownReason };

/**
 * Подпись поля причины: «Что понравилось» / «Чего не хватило» /
 * «Почему не выяснили».
 */
export const desireReasonLabel = (
    choice: PresentationDesireChoice | null,
): string => {
    const override = choice ? REASON_LABEL_OVERRIDE[choice] : undefined;
    if (override) return override;
    const reason = PRESENTATION_DESIRE_CHOICES.find(
        def => def.code === choice,
    )?.reason;
    if (!reason) return PRESENTATION_REPORT_TEXT.desireReasonFallback;
    return reason.charAt(0).toUpperCase() + reason.slice(1);
};

/** Варианты переключателя — подписи из набора бэка. */
export const DESIRE_OPTIONS = PRESENTATION_DESIRE_CHOICES.map(def => ({
    value: def.code,
    label: def.label,
}));

/** Значение переключателя → код выбора; чужое значение — null. */
export const toDesireChoice = (
    value: string,
): PresentationDesireChoice | null =>
    PRESENTATION_DESIRE_CHOICES.find(def => def.code === value)?.code ?? null;
