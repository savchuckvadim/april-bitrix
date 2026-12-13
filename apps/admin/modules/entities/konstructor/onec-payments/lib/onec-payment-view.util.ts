import { ONEC_PAYMENTS_PAGE_SIZE, ONEC_PAYMENTS_TEXT as TEXT } from '../consts/onec-payments.consts';
import type {
    OnecCandidateStatus,
    OnecInvoiceCandidate,
    OnecPayment,
    OnecPaymentAllocation,
    OnecPaymentRef,
    OnecPaymentsFilter,
    OnecPaymentsQuery,
    ResolveDraft,
} from '../model';
import { formatDay, formatMoment, formatRub } from './format.util';
import {
    ONEC_MATCH_TYPE_LABELS,
    ONEC_PAYMENT_STATE_VIEW,
    ONEC_PAYMENT_STATUS_VIEW,
    ONEC_REF_SOURCE_LABELS,
    type OnecLabelView,
} from './onec-payment-labels';
import { candidateRemainder, isSelectableCandidate } from './resolve-draft.util';

/** Фильтры формы → параметры списка; пустые значения в запрос не уходят. */
export const toPaymentsQuery = (
    portalId: number,
    filter: OnecPaymentsFilter,
    page: number,
): OnecPaymentsQuery => {
    const query: OnecPaymentsQuery = { portalId, page, pageSize: ONEC_PAYMENTS_PAGE_SIZE };
    if (filter.state) query.state = filter.state;
    if (filter.from) query.from = filter.from;
    return query;
};

/** Задан ли хоть один фильтр — для кнопки сброса. */
export const hasPaymentsFilter = (filter: OnecPaymentsFilter): boolean =>
    Boolean(filter.state || filter.from);

/**
 * Привязать вручную можно спорное поступление, у которого есть хоть один
 * неотменённый кандидат; отмену поступления привязывать нечем.
 */
export const canResolvePayment = (payment: OnecPayment): boolean =>
    payment.state === 'unmatched' &&
    payment.status === 'paid' &&
    payment.candidates.some(isSelectableCandidate);

/** Отвязать можно найденное или привязанное вручную поступление, у которого есть доли. */
export const canReleasePayment = (payment: OnecPayment): boolean =>
    payment.status === 'paid' &&
    (payment.state === 'matched' || payment.state === 'resolved') &&
    payment.allocations.length > 0;

/** «№ 112-6813 v2». */
export const invoiceLabel = (number: string, version: number): string => `№ ${number} v${version}`;

/** Состав версии счёта: комплект и поставка, что известно. */
export const candidateComposition = (candidate: OnecInvoiceCandidate): string =>
    [candidate.complectTitle, candidate.supplyTitle]
        .filter((part): part is string => Boolean(part))
        .join(' · ') || '—';

/** Ссылка платежа на счёт одной строкой: номер, сумма, дата и откуда взята. */
export const describeRef = (ref: OnecPaymentRef): string => {
    const parts = [
        `№ ${ref.number}`,
        ref.sum != null ? formatRub(ref.sum) : null,
        ref.date ? formatDay(ref.date) : null,
    ].filter((part): part is string => Boolean(part));
    return `${parts.join(' · ')} (${ONEC_REF_SOURCE_LABELS[ref.source] ?? ref.source})`;
};

/** Доли операции одной строкой — для тоста после привязки. */
export const describeAllocations = (allocations: readonly OnecPaymentAllocation[]): string =>
    allocations
        .map(item => `${invoiceLabel(item.number, item.version)}: ${formatRub(item.allocated)}`)
        .join('; ');

/** Текст подтверждения отвязки: какая платёжка и с каких счетов снимутся доли. */
export const describeRelease = (payment: OnecPayment): string => {
    const head = payment.number ? `Платёжка № ${payment.number}` : 'Платёжка';
    const shares = describeAllocations(payment.allocations);
    return (
        `${head} на ${formatRub(payment.sum)}. Доли на счетах (${shares}) снимутся, ` +
        'операция снова станет спорной, в сделку уйдёт «оплата снята».'
    );
};

/** Доля операции на версии счёта для показа. */
export interface OnecAllocationView {
    id: string;
    invoice: string;
    amount: string;
    status: OnecPaymentAllocation['invoiceStatus'];
}

export const toAllocationView = (allocation: OnecPaymentAllocation): OnecAllocationView => ({
    id: allocation.id,
    invoice: invoiceLabel(allocation.number, allocation.version),
    amount: TEXT.allocationOf(formatRub(allocation.allocated), formatRub(allocation.sum)),
    status: allocation.invoiceStatus,
});

/** Кандидат на привязку для показа. */
export interface OnecCandidateView {
    id: string;
    number: string;
    version: string;
    superseded: boolean;
    dealId: string;
    composition: string;
    sum: string;
    status: OnecCandidateStatus;
    remainder: string;
    selectable: boolean;
}

export const toCandidateView = (candidate: OnecInvoiceCandidate): OnecCandidateView => ({
    id: candidate.id,
    number: `№ ${candidate.number}`,
    version: `v${candidate.version}`,
    superseded: candidate.superseded,
    dealId: String(candidate.dealId),
    composition: candidateComposition(candidate),
    sum: formatRub(candidate.sum),
    status: candidate.status,
    remainder: formatRub(candidateRemainder(candidate)),
    selectable: isSelectableCandidate(candidate),
});

/** Строка таблицы оплат: всё уже в виде текста и флагов для показа. */
export interface OnecPaymentRowView {
    id: string;
    receivedAt: string;
    status: OnecLabelView;
    paymentNumber: string;
    paymentDate: string;
    inn: string;
    orgInn: string | null;
    sum: string;
    purpose: string;
    state: OnecLabelView;
    matchType: string | null;
    error: string | null;
    allocations: OnecAllocationView[];
    canResolve: boolean;
    canRelease: boolean;
    /** Показывать ли блок кандидатов под строкой (спорная операция). */
    showCandidates: boolean;
    /** Пояснение вместо списка кандидатов: отмена или кандидатов нет. */
    candidatesNote: string | null;
    refs: string[];
    candidates: OnecCandidateView[];
}

/** Значение, которого нет в справочнике (бэк добавил новое): показать как есть. */
const unknownView = (value: string): OnecLabelView => ({ label: value, tone: 'neutral', hint: '' });

const candidatesNoteOf = (payment: OnecPayment): string | null => {
    if (payment.status === 'cancelled') return TEXT.cancelledHint;
    return payment.candidates.length === 0 ? TEXT.noCandidates : null;
};

/** Пустая строка с бэка показывается так же, как отсутствующее значение. */
export const toPaymentRowView = (payment: OnecPayment): OnecPaymentRowView => ({
    id: payment.operationId,
    receivedAt: formatMoment(payment.receivedAt),
    status: ONEC_PAYMENT_STATUS_VIEW[payment.status] ?? unknownView(payment.status),
    paymentNumber: payment.number ? TEXT.paymentNumber(payment.number) : '—',
    paymentDate: formatDay(payment.paymentDate),
    inn: payment.inn || '—',
    orgInn: payment.orgInn ? TEXT.orgInn(payment.orgInn) : null,
    sum: formatRub(payment.sum),
    purpose: payment.purpose || '—',
    state: ONEC_PAYMENT_STATE_VIEW[payment.state] ?? unknownView(payment.state),
    matchType: payment.matchType ? ONEC_MATCH_TYPE_LABELS[payment.matchType] : null,
    error: payment.error || null,
    allocations: payment.allocations.map(toAllocationView),
    canResolve: canResolvePayment(payment),
    canRelease: canReleasePayment(payment),
    showCandidates: payment.state === 'unmatched',
    candidatesNote: candidatesNoteOf(payment),
    refs: payment.refs.map(describeRef),
    candidates: payment.candidates.map(toCandidateView),
});

/** Шапка окна привязки: платёжка, сумма, плательщик. */
export const describePaymentHead = (payment: OnecPayment): string =>
    [
        payment.number ? `Платёжка № ${payment.number}` : 'Платёжка',
        payment.paymentDate ? `от ${formatDay(payment.paymentDate)}` : null,
        formatRub(payment.sum),
        payment.inn ? `ИНН ${payment.inn}` : null,
    ]
        .filter((part): part is string => Boolean(part))
        .join(' · ');

/** Строка окна привязки: кандидат, отметка и сумма из черновика. */
export interface OnecResolveLineView extends OnecCandidateView {
    label: string;
    checked: boolean;
    sumText: string;
    invalid: boolean;
}

export const toResolveLines = (
    payment: OnecPayment,
    draft: ResolveDraft,
    invalidIds: readonly string[],
): OnecResolveLineView[] =>
    payment.candidates.map(candidate => ({
        ...toCandidateView(candidate),
        label: invoiceLabel(candidate.number, candidate.version),
        checked: candidate.id in draft,
        sumText: draft[candidate.id] ?? '',
        invalid: invalidIds.includes(candidate.id),
    }));

/** Остаток черновика словами: сколько не распределено или сколько лишнего. */
export const describeDraftBalance = (left: number): string | null => {
    if (left > 0) return TEXT.undistributed(formatRub(left));
    if (left < 0) return TEXT.overDistributed(formatRub(-left));
    return null;
};
