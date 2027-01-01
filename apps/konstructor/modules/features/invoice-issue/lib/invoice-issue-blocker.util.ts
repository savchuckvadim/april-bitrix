import type { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
// прямые пути, мимо баррелей: баррели offer-document и bx-rq тянут thunk'и, стор и UI
import { VARIANTS_RELOAD_HINT } from '@/modules/entities/complect-variant/lib/reload-hint';
import { clientTypeBlocker } from '@/modules/entities/offer-document/lib/client-type.util';
import { invoiceInnBlocker } from '@/modules/entities/offer-document/lib/invoice-inn.util';

export const NO_DEAL_BLOCKER = 'Сначала сохраните сделку: счёт выставляется в неё';
export const NO_COMPANY_BLOCKER = 'У сделки нет компании: счёт выставляется на компанию клиента';
export const NO_MAIN_ROW_BLOCKER = 'Соберите комплект: добавьте главный товар кнопкой «Гарант»';
export const COMPOSITION_ERRORS_BLOCKER = 'Исправьте ошибки в составе комплекта, чтобы выставить счёт';
export const NO_REGION_BLOCKER = 'Выберите регион клиента';
export const NO_PROVIDER_BLOCKER = 'Выберите поставщика в шапке';
export const NO_SETS_BLOCKER = 'Отметьте набор, по которому выставить счёт';
export const VARIANTS_BUSY_BLOCKER = 'Варианты записываются, подождите';
export const VARIANTS_FAILED_BLOCKER = `Варианты комплекта не загрузились, счёт без варианта выставлять нельзя: ${VARIANTS_RELOAD_HINT}`;
export const SNAPSHOT_FAILED_BLOCKER = 'Не удалось загрузить сборку сделки: обновите страницу, быстрый счёт без неё не предлагается';
export const DEAL_SENDING_BLOCKER = 'Сделка сохраняется, подождите';

export interface InvoiceIssueBlockerInput {
    hasDomain: boolean;
    dealId: number | null;
    /**
     * Экспресс-счёт из компании без сделки: сделку создаст сама форма
     * («Создать сделку и выставить счёт»), «сначала сохраните сделку» не действует
     */
    canCreateDeal: boolean;
    /** Компания сделки: счёт выставляется на неё */
    companyId: number;
    hasMainRow: boolean;
    /** Ошибки состава при строгости «не пропускать»: selectIsInvoiceClosedByErrors */
    hasCompositionErrors: boolean;
    regionCode: string | null;
    hasProvider: boolean;
    clientType: RQ_TYPE | null;
    /** ИНН текущего реквизита клиента */
    requisiteInn: string | null;
    isNothingChosen: boolean;
    isVariantsBusy: boolean;
    /** На портале есть смарт вариантов, а список не загрузился */
    isVariantsFailed: boolean;
    /** Открыт отклонённый вариант: причина с подсказкой, как его вернуть (rejectedVariantBlocker) */
    rejectedVariant: string | null;
    /** Слепок сделки не загрузился: сборка неизвестна */
    isSnapshotFailed: boolean;
    /** Фоновое сохранение сделки («Далее») ждёт ответа бэка: isDealSendBlockingInvoice */
    isDealSending: boolean;
}

/**
 * Сохранение сделки держит счёт, пока бэк не принял запрос и не записан слепок
 * (фаза request): тогда же создаётся сделка и пишется сборка. Опрос записи
 * (фаза write, DEAL_WRITE_POLL) счёт не держит.
 */
export const isDealSendBlockingInvoice = (dealSend: { status: string; phase: string | null }): boolean =>
    dealSend.status === 'sending' && dealSend.phase === 'request';

/**
 * Почему счёт сейчас не выставить: подпись к заблокированной кнопке; null —
 * можно. Тип клиента и ИНН те же блокеры, что у КП со счётом: по ним бэк
 * подбирает шаблон и печатает плательщика. Без сделки счёт ждёт её сохранения,
 * кроме экспресс-счёта из компании: там сделку создаёт кнопка формы, а
 * компания, ИНН и тип клиента, поставщик и регион проверяются как обычно.
 */
export const invoiceIssueBlocker = (input: InvoiceIssueBlockerInput): string | null => {
    if (!input.hasDomain || (input.dealId === null && !input.canCreateDeal)) return NO_DEAL_BLOCKER;
    if (!input.companyId) return NO_COMPANY_BLOCKER;
    if (input.isSnapshotFailed) return SNAPSHOT_FAILED_BLOCKER;
    if (!input.hasMainRow) return NO_MAIN_ROW_BLOCKER;
    if (input.hasCompositionErrors) return COMPOSITION_ERRORS_BLOCKER;
    if (!input.regionCode) return NO_REGION_BLOCKER;
    if (!input.hasProvider) return NO_PROVIDER_BLOCKER;
    if (input.isNothingChosen) return NO_SETS_BLOCKER;
    if (input.isVariantsFailed) return VARIANTS_FAILED_BLOCKER;
    if (input.isDealSending) return DEAL_SENDING_BLOCKER;
    if (input.isVariantsBusy) return VARIANTS_BUSY_BLOCKER;
    if (input.rejectedVariant) return input.rejectedVariant;
    return clientTypeBlocker(input.clientType) ?? invoiceInnBlocker(true, input.requisiteInn);
};
