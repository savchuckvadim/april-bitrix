// Доменные типы оплат из 1С (раздел «Оплаты из 1С» конструктора портала).
// UI и хуки импортируют только отсюда; сгенерированные DTO — только здесь.
import type {
    AdminInvoiceCandidateDto,
    AdminInvoiceCandidateDtoStatus,
    AdminOnecAllocationInputDto,
    AdminOnecPaymentDto,
    AdminOnecPaymentDtoMatchType,
    AdminOnecPaymentDtoState,
    AdminOnecPaymentDtoStatus,
    AdminOnecPaymentListDto,
    AdminOnecPaymentRefDto,
    AdminOnecPaymentRefDtoSource,
    AdminOnecPaymentsListParams,
    OnecPaymentAllocationDto,
} from '@workspace/nest-admin-api';
import { AdminOnecPaymentDtoState as ONEC_PAYMENT_STATE } from '@workspace/nest-admin-api';

/** Сырые ответы бэка: читает только хелпер и нормализатор. */
export type OnecPaymentRaw = AdminOnecPaymentDto;
export type OnecPaymentPageRaw = AdminOnecPaymentListDto;
export type OnecPaymentRefRaw = AdminOnecPaymentRefDto;
export type OnecInvoiceCandidateRaw = AdminInvoiceCandidateDto;

/** Запрос страницы оплат портала. */
export type OnecPaymentsQuery = AdminOnecPaymentsListParams;
/** Доля ручной привязки: версия счёта и сумма на неё. */
export type OnecAllocationInput = AdminOnecAllocationInputDto;
/** Активная доля операции на версии счёта. */
export type OnecPaymentAllocation = OnecPaymentAllocationDto;

/** Что прислала 1С: paid — проведено, cancelled — отменено. */
export type OnecPaymentStatus = AdminOnecPaymentDtoStatus;
/** Чем кончилась обработка: queued / matched / unmatched / resolved / failed. */
export type OnecPaymentState = AdminOnecPaymentDtoState;
/** Как найден счёт: по номеру, по ИНН и сумме, вручную. */
export type OnecMatchType = NonNullable<AdminOnecPaymentDtoMatchType>;
/** Статус версии счёта: issued / partial / paid / cancelled. */
export type OnecCandidateStatus = AdminInvoiceCandidateDtoStatus;
/** Откуда ссылка на счёт: расшифровка 1С или назначение платежа. */
export type OnecPaymentRefSource = AdminOnecPaymentRefDtoSource;

export { ONEC_PAYMENT_STATE };

/**
 * Поля, которые бэк описал как `string | null` / `number | null` без явного
 * типа в Swagger: orval сгенерировал для них `{ [key: string]: unknown } | null`.
 * Нормализатор (`lib/onec-payment-normalize.util.ts`) приводит их к настоящим
 * типам без слепых кастов.
 */
export interface OnecPaymentRef extends Omit<OnecPaymentRefRaw, 'sum' | 'date'> {
    /** Сумма на этот счёт; null — номер из назначения, суммы нет. */
    sum: number | null;
    /** Дата счёта в 1С. */
    date: string | null;
}

type CandidateLooseKey = 'paidSum' | 'complectTitle' | 'supplyTitle' | 'clientInn';

/** Версия счёта, к которой можно привязать оплату. */
export interface OnecInvoiceCandidate extends Omit<OnecInvoiceCandidateRaw, CandidateLooseKey> {
    paidSum: number | null;
    complectTitle: string | null;
    supplyTitle: string | null;
    clientInn: string | null;
}

type PaymentLooseKey =
    | 'matchType'
    | 'error'
    | 'receivedAt'
    | 'processedAt'
    | 'number'
    | 'paymentDate'
    | 'inn'
    | 'orgInn'
    | 'purpose'
    | 'invoice'
    | 'refs'
    | 'candidates';

/** Операция оплаты: что прислала 1С, итог обработки, доли и кандидаты. */
export interface OnecPayment extends Omit<OnecPaymentRaw, PaymentLooseKey> {
    matchType: OnecMatchType | null;
    error: string | null;
    /** Когда операция принята (ISO 8601). */
    receivedAt: string | null;
    processedAt: string | null;
    /** Номер поступления в 1С. */
    number: string | null;
    /** Дата поступления, yyyy-MM-dd. */
    paymentDate: string | null;
    /** ИНН плательщика. */
    inn: string | null;
    /** ИНН нашей организации. */
    orgInn: string | null;
    purpose: string | null;
    refs: OnecPaymentRef[];
    candidates: OnecInvoiceCandidate[];
}

/** Страница оплат: свежие первыми. */
export interface OnecPaymentPage extends Omit<OnecPaymentPageRaw, 'items'> {
    items: OnecPayment[];
}

/** Фильтры списка в том виде, в каком их держит форма. */
export interface OnecPaymentsFilter {
    state?: OnecPaymentState;
    /** Приняты с этого дня, yyyy-MM-dd. */
    from?: string;
}

/**
 * Черновик ручной привязки: id версии счёта → сумма текстом поля ввода.
 * Отмеченный счёт есть в черновике, снятый — нет.
 */
export type ResolveDraft = Readonly<Record<string, string>>;

/** Итог черновика для подвала окна привязки. */
export interface ResolveDraftSummary {
    /** Сколько счетов отмечено. */
    selected: number;
    /** Сколько распределено по отмеченным счетам. */
    total: number;
    /** Сколько осталось от суммы платежа; меньше нуля — распределено больше. */
    left: number;
    /** Отмеченные счета без корректной суммы. */
    invalidIds: string[];
    /** Почему отправить нельзя; null — можно. */
    problem: string | null;
}
