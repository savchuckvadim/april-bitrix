import { ONEC_PAYMENTS_TEXT } from '../consts/onec-payments.consts';
import type {
    OnecAllocationInput,
    OnecInvoiceCandidate,
    OnecPayment,
    ResolveDraft,
    ResolveDraftSummary,
} from '../model';

/**
 * Чистые операции над черновиком ручной привязки — без React и сети, чтобы
 * проверять тестами. Черновик: id версии счёта → сумма текстом поля.
 */

/** Округление до копеек: суммы складываются без хвостов плавающей точки. */
export const roundKopecks = (value: number): number => Math.round(value * 100) / 100;

/** Сколько осталось оплатить по версии счёта; неизвестная оплата считается нулём. */
export const candidateRemainder = (candidate: OnecInvoiceCandidate): number =>
    Math.max(0, roundKopecks(candidate.sum - (candidate.paidSum ?? 0)));

/** Отменённый счёт бэк к привязке не примет. */
export const isSelectableCandidate = (candidate: OnecInvoiceCandidate): boolean =>
    candidate.status !== 'cancelled';

/** Сумма из поля: пробелы и запятая допустимы («50 432,50»); мусор → null. */
export const parseSum = (text: string): number | null => {
    const normalized = text.replace(/\s/g, '').replace(',', '.');
    if (!normalized) return null;
    const value = Number(normalized);
    return Number.isFinite(value) ? roundKopecks(value) : null;
};

/** Число → текст поля ввода (точка как разделитель копеек). */
export const toSumText = (value: number): string => String(roundKopecks(value));

/** Сколько распределено по черновику; пустые и кривые суммы не считаются. */
export const draftTotal = (draft: ResolveDraft): number =>
    roundKopecks(
        Object.values(draft).reduce((acc, text) => acc + Math.max(0, parseSum(text) ?? 0), 0),
    );

/**
 * Сумма по умолчанию для только что отмеченного счёта: остаток счёта в
 * пределах нераспределённой части платежа. Оплаченный счёт без остатка
 * получает всю нераспределённую часть. Платёж уже распределён целиком — null,
 * сумму вводит менеджер.
 */
export const defaultShare = (
    payment: OnecPayment,
    draft: ResolveDraft,
    candidate: OnecInvoiceCandidate,
): number | null => {
    const left = roundKopecks(payment.sum - draftTotal(draft));
    if (left <= 0) return null;
    const remainder = candidateRemainder(candidate);
    return remainder > 0 ? Math.min(remainder, left) : left;
};

/** Отметить счёт (с суммой по умолчанию) или снять отметку. */
export const toggleCandidate = (
    payment: OnecPayment,
    draft: ResolveDraft,
    candidate: OnecInvoiceCandidate,
): ResolveDraft => {
    if (candidate.id in draft) {
        return Object.fromEntries(Object.entries(draft).filter(([id]) => id !== candidate.id));
    }
    if (!isSelectableCandidate(candidate)) return draft;
    const share = defaultShare(payment, draft, candidate);
    return { ...draft, [candidate.id]: share == null ? '' : toSumText(share) };
};

/** Поменять сумму отмеченного счёта; неотмеченный не трогается. */
export const setDraftSum = (draft: ResolveDraft, invoiceId: string, text: string): ResolveDraft =>
    invoiceId in draft ? { ...draft, [invoiceId]: text } : draft;

/** Стартовый черновик: единственный подходящий счёт отмечен сразу. */
export const initialDraft = (payment: OnecPayment): ResolveDraft => {
    const selectable = payment.candidates.filter(isSelectableCandidate);
    const [only] = selectable;
    return selectable.length === 1 && only ? toggleCandidate(payment, {}, only) : {};
};

/** Итог черновика: сколько распределено, что мешает отправить. */
export const summarizeDraft = (payment: OnecPayment, draft: ResolveDraft): ResolveDraftSummary => {
    const ids = Object.keys(draft);
    const invalidIds = ids.filter(id => {
        const value = parseSum(draft[id] ?? '');
        return value == null || value <= 0;
    });
    const total = draftTotal(draft);
    const problem =
        ids.length === 0
            ? ONEC_PAYMENTS_TEXT.pickInvoice
            : invalidIds.length > 0
              ? ONEC_PAYMENTS_TEXT.fixSums
              : null;
    return {
        selected: ids.length,
        total,
        left: roundKopecks(payment.sum - total),
        invalidIds,
        problem,
    };
};

/**
 * Черновик → доли запроса в порядке списка кандидатов: первый отмеченный
 * счёт бэк считает основным счётом операции.
 */
export const toAllocations = (
    candidates: readonly OnecInvoiceCandidate[],
    draft: ResolveDraft,
): OnecAllocationInput[] =>
    candidates.flatMap(candidate => {
        if (!(candidate.id in draft)) return [];
        const sum = parseSum(draft[candidate.id] ?? '');
        return sum != null && sum > 0 ? [{ invoiceId: candidate.id, sum }] : [];
    });
