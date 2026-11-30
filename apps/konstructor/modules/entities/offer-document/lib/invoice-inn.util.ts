import type { RootState } from '@/modules/app/model/store';
// прямой путь, мимо барреля: селектор читают блокеры и слушатели оболочки
import { selectCurrentRequisiteInn } from '../../client-inn/model/selectors';
import { selectInvoiceRequested } from './select-invoice';

/** Подпись к заблокированной кнопке «Сформировать»: счёт без ИНН клиента не выставляется. */
export const INVOICE_INN_REQUIRED_BLOCKER = 'Для счёта нужен ИНН клиента: заполните реквизиты';

/**
 * Счёт выставляется только клиенту с ИНН в текущем реквизите: ИНН заносят
 * через реквизиты, вместе с остальными данными плательщика. КП без счёта
 * этим блокером не закрывается, превью тоже.
 */
export const invoiceInnBlocker = (
    isInvoiceRequested: boolean,
    requisiteInn: string | null,
): string | null => (isInvoiceRequested && !requisiteInn ? INVOICE_INN_REQUIRED_BLOCKER : null);

/** Счёт просят, а ИНН в текущем реквизите нет. */
export const selectInvoiceInnMissing = (state: RootState): boolean =>
    invoiceInnBlocker(selectInvoiceRequested(state), selectCurrentRequisiteInn(state)) !== null;

/** Блокер снимается на экране реквизитов: рядом с ним показываем ссылку туда. */
export const isRequisitesBlocker = (blocker: string | null): boolean =>
    blocker === INVOICE_INN_REQUIRED_BLOCKER;
