import type { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
// прямые пути, мимо баррелей: баррели offer-document и bx-rq тянут thunk'и, стор и UI
import { clientTypeBlocker } from '@/modules/entities/offer-document/lib/client-type.util';
import { invoiceInnBlocker } from '@/modules/entities/offer-document/lib/invoice-inn.util';

export const NO_DEAL_BLOCKER = 'Сначала сохраните сделку: счёт выставляется в неё';
export const NO_COMPANY_BLOCKER = 'У сделки нет компании: счёт выставляется на компанию клиента';
export const NO_MAIN_ROW_BLOCKER = 'Соберите комплект: добавьте главный товар кнопкой «Гарант»';
export const NO_REGION_BLOCKER = 'Выберите регион клиента';
export const NO_PROVIDER_BLOCKER = 'Выберите поставщика в шапке';
export const NO_SETS_BLOCKER = 'Отметьте набор, по которому выставить счёт';
export const VARIANTS_BUSY_BLOCKER = 'Варианты записываются, подождите';
export const VARIANTS_FAILED_BLOCKER =
    'Варианты комплекта не загрузились, счёт без варианта выставлять нельзя: обновите страницу';
export const SNAPSHOT_FAILED_BLOCKER = 'Не удалось загрузить сборку сделки: обновите страницу, быстрый счёт без неё не предлагается';
export const DEAL_SENDING_BLOCKER = 'Сделка сохраняется, подождите';

export interface InvoiceIssueBlockerInput {
    hasDomain: boolean;
    dealId: number | null;
    /** Компания сделки: счёт выставляется на неё */
    companyId: number;
    hasMainRow: boolean;
    regionCode: string | null;
    hasProvider: boolean;
    clientType: RQ_TYPE | null;
    /** ИНН текущего реквизита клиента */
    requisiteInn: string | null;
    isNothingChosen: boolean;
    isVariantsBusy: boolean;
    /** На портале есть смарт вариантов, а список не загрузился */
    isVariantsFailed: boolean;
    /** Слепок сделки не загрузился: сборка неизвестна */
    isSnapshotFailed: boolean;
    /** Фоновое сохранение сделки («Далее») ждёт ответа бэка: isDealSendBlockingInvoice */
    isDealSending: boolean;
}

/**
 * Сохранение сделки держит счёт, пока бэк не принял запрос и не записан слепок
 * (фаза request): тогда же создаётся сделка и пишется сборка. Опрос записи
 * (фаза write) счёт не держит — до 25 с ожидания ни на что не влияют.
 */
export const isDealSendBlockingInvoice = (dealSend: { status: string; phase: string | null }): boolean =>
    dealSend.status === 'sending' && dealSend.phase === 'request';

/**
 * Почему счёт сейчас не выставить: подпись к заблокированной кнопке; null —
 * можно. Тип клиента и ИНН те же блокеры, что у КП со счётом: по ним бэк
 * подбирает шаблон и печатает плательщика.
 */
export const invoiceIssueBlocker = (input: InvoiceIssueBlockerInput): string | null => {
    if (!input.hasDomain || input.dealId === null) return NO_DEAL_BLOCKER;
    if (!input.companyId) return NO_COMPANY_BLOCKER;
    if (input.isSnapshotFailed) return SNAPSHOT_FAILED_BLOCKER;
    if (!input.hasMainRow) return NO_MAIN_ROW_BLOCKER;
    if (!input.regionCode) return NO_REGION_BLOCKER;
    if (!input.hasProvider) return NO_PROVIDER_BLOCKER;
    if (input.isNothingChosen) return NO_SETS_BLOCKER;
    if (input.isVariantsFailed) return VARIANTS_FAILED_BLOCKER;
    if (input.isDealSending) return DEAL_SENDING_BLOCKER;
    if (input.isVariantsBusy) return VARIANTS_BUSY_BLOCKER;
    return clientTypeBlocker(input.clientType) ?? invoiceInnBlocker(true, input.requisiteInn);
};
