import type { RootState } from '@/modules/app/model/store';
// прямые пути, мимо барреля: селектор и проверку читают блокеры и слушатели оболочки
import { normalizeInn } from '../../client-inn/lib/inn-validate.util';
import { selectCurrentRequisiteInn } from '../../client-inn/model/selectors';
import { selectInvoiceRequested } from './select-invoice';

/** Что не так с ИНН для счёта: его нет в текущем реквизите или он записан с ошибкой. */
export type InvoiceInnProblem = 'missing' | 'invalid';

/** Подписи к заблокированной кнопке «Сформировать». */
export const INVOICE_INN_REQUIRED_BLOCKER = 'Для счёта нужен ИНН клиента: заполните реквизиты';
export const INVOICE_INN_INVALID_BLOCKER =
    'ИНН в реквизитах записан с ошибкой: исправьте его, со счётом он не уйдёт';

const BLOCKER_OF: Record<InvoiceInnProblem, string> = {
    missing: INVOICE_INN_REQUIRED_BLOCKER,
    invalid: INVOICE_INN_INVALID_BLOCKER,
};

/** Короткая строка под вопросами о счёте. */
export const INVOICE_INN_NOTICE: Record<InvoiceInnProblem, string> = {
    missing: 'Счёту нужен ИНН клиента из реквизитов.',
    invalid: 'ИНН в реквизитах записан с ошибкой.',
};

/**
 * Счёт выставляется только клиенту с верным ИНН в текущем реквизите: ИНН
 * заносят через реквизиты, вместе с остальными данными плательщика, а форма
 * реквизитов контрольную сумму не проверяет, поэтому проверка стоит здесь
 * (10 цифр у организации, 12 у ИП и физлица). КП без счёта ИНН не требует.
 */
export const invoiceInnProblem = (
    isInvoiceRequested: boolean,
    requisiteInn: string | null,
): InvoiceInnProblem | null => {
    if (!isInvoiceRequested) return null;
    if (!requisiteInn) return 'missing';
    return normalizeInn(requisiteInn) ? null : 'invalid';
};

/** Блокер формирования КП со счётом; превью им не закрывается. */
export const invoiceInnBlocker = (
    isInvoiceRequested: boolean,
    requisiteInn: string | null,
): string | null => {
    const problem = invoiceInnProblem(isInvoiceRequested, requisiteInn);
    return problem ? BLOCKER_OF[problem] : null;
};

/** Что не так с ИНН для счёта в текущем состоянии; null — всё в порядке или счёт не просят. */
export const selectInvoiceInnProblem = (state: RootState): InvoiceInnProblem | null =>
    invoiceInnProblem(selectInvoiceRequested(state), selectCurrentRequisiteInn(state));

/** Счёт просят, а ИНН в текущем реквизите нет: шапка это подсвечивает. */
export const selectInvoiceInnMissing = (state: RootState): boolean =>
    selectInvoiceInnProblem(state) === 'missing';

/** Блокер снимается на экране реквизитов: рядом с ним показываем ссылку туда. */
export const isRequisitesBlocker = (blocker: string | null): boolean =>
    blocker === INVOICE_INN_REQUIRED_BLOCKER || blocker === INVOICE_INN_INVALID_BLOCKER;
