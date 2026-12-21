import { formatRub } from '@/modules/shared/lib/money';
import { NETWORK_ERROR_TEXT, requestErrorText } from '@/modules/shared/lib/request-error.util';
import {
    DealInvoicePayLinkErrorCode,
    type DealInvoice,
    type DealInvoicePayLink,
    type DealInvoicePayLinkResult,
} from '../model';

/** Пометка у строки со ссылкой, которая пережила свой счёт. */
export const STALE_PAY_LINK_NOTE = 'Ссылка устарела, но может принимать оплату';

/** Запасной текст отказа: код неизвестен или ответ без кода. */
export const PAY_LINK_FALLBACK_ERROR = 'Не удалось создать ссылку на оплату. Повторите чуть позже.';

/** Что показывает у строки счёта кнопка ссылки на оплату. */
export type PayLinkRowView =
    | { kind: 'none'; buttonLabel: null; note: null }
    /** Ссылки ещё нет, её можно выдать: кнопка открывает окно с e-mail. */
    | { kind: 'create'; buttonLabel: string; note: null }
    /** Ссылка есть и действует: окно сразу показывает её. */
    | { kind: 'open'; buttonLabel: string; note: null }
    /** Ссылка осталась от прежней версии или аннулированного счёта, либо счёт уже оплачен: только просмотр. */
    | { kind: 'stale'; buttonLabel: string; note: string | null };

/** Кнопка и пометка ссылки на оплату по полям счёта. Новая выдача возможна только при `payLinkAvailable`. */
export const payLinkRowView = (
    invoice: Pick<DealInvoice, 'payLink' | 'payLinkAvailable' | 'status'>,
): PayLinkRowView => {
    const { payLink, payLinkAvailable, status } = invoice;
    if (payLink) {
        if (payLink.stale) {
            return { kind: 'stale', buttonLabel: 'Показать ссылку', note: STALE_PAY_LINK_NOTE };
        }
        // оплаченному счёту ссылка больше не нужна: кнопка ведёт на просмотр
        return status === 'paid'
            ? { kind: 'stale', buttonLabel: 'Показать ссылку', note: null }
            : { kind: 'open', buttonLabel: 'Ссылка на оплату', note: null };
    }
    return payLinkAvailable
        ? { kind: 'create', buttonLabel: 'Ссылка на оплату', note: null }
        : { kind: 'none', buttonLabel: null, note: null };
};

/** Остаток к оплате, как считает бэк: частично оплаченный — `sum - paidSum`, выданный — вся сумма; до копеек. */
export const payLinkAmountDue = (invoice: Pick<DealInvoice, 'status' | 'sum' | 'paidSum'>): number => {
    const due = invoice.status === 'partial' ? invoice.sum - (invoice.paidSum ?? 0) : invoice.sum;
    return Math.max(0, Math.round(due * 100) / 100);
};

/** Что не так с готовой ссылкой, когда счёт ушёл вперёд: оплачен или остаток стал другим. */
export type PayLinkDrift =
    | { kind: 'paid' }
    | { kind: 'amount'; linkAmount: number; due: number }
    | null;

/** Готовая ссылка сверяется с нынешним счётом: оплаченный счёт и расхождение суммы показываются менеджеру. */
export const payLinkDrift = (
    invoice: Pick<DealInvoice, 'status' | 'sum' | 'paidSum'>,
    link: Pick<DealInvoicePayLink, 'amount'>,
): PayLinkDrift => {
    if (invoice.status === 'paid') return { kind: 'paid' };
    const due = payLinkAmountDue(invoice);
    return Math.abs(link.amount - due) >= 0.005 ? { kind: 'amount', linkAmount: link.amount, due } : null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Предел длины адреса по RFC 5321. */
export const PAY_LINK_EMAIL_MAX_LENGTH = 254;

/** Адрес похож на e-mail: точную проверку делает бэк (`PAY_LINK_INVALID_EMAIL`). */
export const isPayLinkEmailValid = (email: string): boolean => {
    const trimmed = email.trim();
    return trimmed.length <= PAY_LINK_EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(trimmed);
};

interface ContactWithEmails {
    origin: 'deal' | 'company' | 'both';
    emails: readonly { value: string }[];
}

interface ContactScope {
    dealId: number | null;
    companyId: number | null;
}

/**
 * Первый годный e-mail среди контактов сделки: сначала контакты сделки
 * (`deal`, `both`), потом компании. Контакты загружены не для нынешней
 * сделки и компании (или не загружены), подстановки нет: пустая строка.
 */
export const pickContactEmail = (
    contacts: readonly ContactWithEmails[],
    loadedFor: ContactScope | null,
    current: ContactScope,
): string => {
    if (!loadedFor || loadedFor.dealId !== current.dealId || loadedFor.companyId !== current.companyId) {
        return '';
    }
    const ordered = [
        ...contacts.filter(contact => contact.origin !== 'company'),
        ...contacts.filter(contact => contact.origin === 'company'),
    ];
    for (const contact of ordered) {
        for (const email of contact.emails) {
            const value = email.value.trim();
            if (isPayLinkEmailValid(value)) return value;
        }
    }
    return '';
};

export interface PayLinkError {
    /** Известный код отказа; иначе null. */
    code: DealInvoicePayLinkErrorCode | null;
    text: string;
}

const KNOWN_CODES: readonly string[] = Object.values(DealInvoicePayLinkErrorCode);

const knownCode = (value: unknown): DealInvoicePayLinkErrorCode | null =>
    typeof value === 'string' && KNOWN_CODES.includes(value) ? (value as DealInvoicePayLinkErrorCode) : null;

/**
 * Отказ выдачи ссылки для менеджера. Известный код `PAY_LINK_*`: текст бэка
 * как есть. Ответ без известного кода: русский запасной текст, сырое сообщение
 * сервера не показывается. Нет связи: текст про сеть.
 */
export const parsePayLinkError = (failure: unknown): PayLinkError => {
    const error = failure as {
        isAxiosError?: unknown;
        response?: { data?: { code?: unknown } } | null;
    } | null;
    const code = knownCode(error?.response?.data?.code);
    if (code) return { code, text: requestErrorText(failure, PAY_LINK_FALLBACK_ERROR) };
    if (error?.isAxiosError === true && !error.response) return { code: null, text: NETWORK_ERROR_TEXT };
    return { code: null, text: PAY_LINK_FALLBACK_ERROR };
};

/** Ссылка из ответа выдачи в виде, в каком она лежит в строке счёта. */
export const payLinkFromResult = (result: DealInvoicePayLinkResult): DealInvoicePayLink => ({
    payUrl: result.payUrl,
    qrUrl: result.qrUrl,
    status: result.status,
    email: result.email,
    amount: result.amount,
    createdAt: result.createdAt,
    stale: result.stale,
});

/** Подпись статуса ссылки со слов сервиса оплат на момент выдачи. */
export const payLinkStatusLabel = (status: DealInvoicePayLink['status']): string => {
    switch (status) {
        case 'paid':
            return 'При выдаче: оплачена';
        case 'pending':
            return 'При выдаче: ждёт оплаты';
        default:
            return 'Статус сервиса оплат неизвестен';
    }
};

/** Текст для менеджера о расхождении готовой ссылки со счётом; null, когда ссылка сходится. */
export const payLinkDriftText = (drift: PayLinkDrift): string | null => {
    if (!drift) return null;
    if (drift.kind === 'paid') return 'Счёт оплачен.';
    return `После выдачи ссылки по счёту прошла оплата: прежняя ссылка на ${formatRub(drift.linkAmount)} ещё действует, остаток ${formatRub(drift.due)}. Сообщите клиенту сумму вручную.`;
};
