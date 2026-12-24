'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    INVOICE_ANSWER_TITLE,
    INVOICE_INN_NOTICE,
    invoiceNumberHint,
    offerDocumentActions,
    saveOfferInvoiceField,
    selectHasComparisonSets,
    selectInvoiceInnProblem,
    selectInvoiceInnProblemIgnoringPermission,
    selectInvoiceRequested,
    selectOfferInvoice,
    selectOfferInvoicePeek,
    selectOfferInvoiceSaveError,
    setOfferInvoiceNumber,
    visibleInvoiceAnswers,
    type OfferInvoiceAnswer,
} from '@/modules/entities/offer-document';

/**
 * Счёт к КП: «Сделать счёт?», «Сделать счета для всех товаров?» (только когда
 * в КП есть наборы для сравнения), «Оплатить счёт до» и номер. Дата и номер
 * видны, когда просят хоть один счёт, и по blur пишутся в сделку. Счёту нужен
 * верный ИНН клиента в текущем реквизите: пока его нет или он записан с
 * ошибкой, блок об этом говорит. Менеджер может разрешить счёт без ИНН:
 * блокер снимается, бэк печатает ИНН из «Кому», если он там есть.
 */
export const useOfferInvoice = () => {
    const dispatch = useAppDispatch();
    const invoice = useAppSelector(selectOfferInvoice);
    const withComparisonSets = useAppSelector(selectHasComparisonSets);
    const requested = useAppSelector(selectInvoiceRequested);
    const innProblem = useAppSelector(selectInvoiceInnProblem);
    const rawInnProblem = useAppSelector(selectInvoiceInnProblemIgnoringPermission);
    const withoutInn = useAppSelector(state => state.offerDocument.invoiceWithoutInn);
    const peek = useAppSelector(selectOfferInvoicePeek);
    const saveError = useAppSelector(selectOfferInvoiceSaveError);

    return {
        answers: visibleInvoiceAnswers(withComparisonSets).map(answer => ({
            answer,
            title: INVOICE_ANSWER_TITLE[answer],
            value: invoice[answer],
        })),
        // дата и номер нужны, пока просят хоть один счёт
        detailsVisible: requested,
        // что не так с ИНН для счёта: строка со ссылкой на реквизиты
        innNotice: innProblem ? INVOICE_INN_NOTICE[innProblem] : null,
        // галочка «без ИНН» видна, пока с ИНН проблема или разрешение уже стоит
        canAllowWithoutInn: Boolean(rawInnProblem) || withoutInn,
        withoutInn,
        setWithoutInn: (value: boolean) => dispatch(offerDocumentActions.setInvoiceWithoutInn(value)),
        invoiceDate: invoice.invoiceDate,
        invoiceNumber: invoice.invoiceNumber,
        // пустой номер: подпись, что сейчас хранит нумератор (или что номер присвоит он)
        numberHint: invoiceNumberHint(invoice.invoiceNumber, peek),
        saveError,
        setAnswer: (answer: OfferInvoiceAnswer, value: boolean) =>
            dispatch(offerDocumentActions.setInvoiceAnswer({ answer, value })),
        setDate: (value: string) => dispatch(offerDocumentActions.setInvoiceDate(value)),
        setNumber: (value: string) => dispatch(setOfferInvoiceNumber(value)),
        saveDate: () => void dispatch(saveOfferInvoiceField('invoiceDate')),
        saveNumber: () => void dispatch(saveOfferInvoiceField('invoiceNumber')),
    };
};
