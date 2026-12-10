import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/event-sales-flow';
import type { RootState } from '@/modules/app/model/store';
import { selectConcurentsSnapshot } from '@/modules/features/PurchaseSignals';
import { toHumanDate } from '@/modules/shared/lib/crm-date';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import {
    composeSystemValue,
    extractPaidInput,
} from './check-presentation.system';

const CODES = PBX_SALES_EVENT_FIELD_CODES;

/** Сроки конкурента в карточке «Конкуренты» (`CONCURENT_DATE_FIELDS`). */
const CONCURENT_DATE_CODES = {
    paidTill: 'op_concurent_pay_date',
    contractTill: 'op_concurent_contract_date',
} as const;

/** Контакт «С кем говорили», если выбран. */
const reportContactOf = (state: RootState) =>
    state.contact.current.report ?? null;

/** Должность контакта из Битрикса, без краевых пробелов; нет — пусто. */
const postOf = (contact: { POST?: unknown } | null): string =>
    typeof contact?.POST === 'string' ? contact.POST.trim() : '';

const hasItem = (state: RootState, code: string): boolean =>
    state.afterPresentation.checkPresentation.items.some(
        item => item.code === code,
    );

/**
 * Что дописать к ответам формы в отправляемый снимок (`commitAnswers`):
 *
 * - «С какой системой работает» — собранная строка: конкуренты, сроки и
 *   ввод «Сколько платят» (`composeSystemValue`). В рабочей копии формы
 *   остаётся только ввод менеджера — повторная отправка не дублирует;
 * - «Собеседник» — должность выбранного контакта из Битрикса, когда
 *   менеджер своей не вписал (форма показывает её строкой «Имя ·
 *   Должность»).
 */
export const selectReportSubmitOverrides = (
    state: RootState,
): Record<string, CheckPresentationValue> => {
    const answers = state.afterPresentation.checkPresentation.answers;
    const overrides: Record<string, CheckPresentationValue> = {};

    if (hasItem(state, CODES.op_5k_competitor)) {
        const snapshot = selectConcurentsSnapshot(state);
        const dateOf = (code: string): string =>
            toHumanDate(
                snapshot.dates.find(date => date.code === code)?.value ?? '',
            );
        overrides[CODES.op_5k_competitor] = composeSystemValue({
            concurents: snapshot.names,
            paidTill: dateOf(CONCURENT_DATE_CODES.paidTill),
            contractTill: dateOf(CONCURENT_DATE_CODES.contractTill),
            paid: extractPaidInput(
                answers[CODES.op_5k_competitor],
                snapshot.names,
            ),
        });
    }

    const post = CODES.op_pres_interlocutor_post;
    const contactPost = postOf(reportContactOf(state));
    if (hasItem(state, post) && !answers[post]?.trim() && contactPost) {
        overrides[post] = contactPost;
    }

    return overrides;
};

/** Должность, которую записать в контакт «С кем говорили». */
export interface InterlocutorPostWrite {
    contactId: number;
    post: string;
}

/**
 * Записать ли должность из отчёта в контакт: контакт выбран, в Битриксе у
 * него должность ПУСТАЯ, а в отправленном отчёте она есть. Заполненную
 * должность контакта отчёт не перетирает никогда.
 */
export const selectInterlocutorPostWrite = (
    state: RootState,
): InterlocutorPostWrite | null => {
    const contact = reportContactOf(state);
    const contactId = Number(contact?.ID);
    if (!contact || !Number.isFinite(contactId) || contactId <= 0) return null;
    if (postOf(contact)) return null;
    const post =
        state.afterPresentation.checkPresentation.committed[
            CODES.op_pres_interlocutor_post
        ]?.trim() ?? '';
    return post ? { contactId, post } : null;
};
