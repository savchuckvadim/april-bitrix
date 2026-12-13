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

/** Запрос страницы оплат портала. */
export type OnecPaymentsQuery = AdminOnecPaymentsListParams;
/** Доля ручной привязки: версия счёта и сумма на неё. */
export type OnecAllocationInput = AdminOnecAllocationInputDto;
/** Активная доля операции на версии счёта. */
export type OnecPaymentAllocation = OnecPaymentAllocationDto;
/** Ссылка платежа на счёт; `sum: null` — номер из назначения, суммы нет. */
export type OnecPaymentRef = AdminOnecPaymentRefDto;
/** Версия счёта, к которой можно привязать оплату. */
export type OnecInvoiceCandidate = AdminInvoiceCandidateDto;
/** Операция оплаты: что прислала 1С, итог обработки, доли и кандидаты. */
export type OnecPayment = AdminOnecPaymentDto;
/** Страница оплат: свежие первыми. */
export type OnecPaymentPage = AdminOnecPaymentListDto;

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
