/** Экранные состояния флоу событий; сами роуты — нативные Next-страницы. */
export enum ROUTE_EVENT {
    LIST = 'list',
    ITEM = 'item',
    FINISH = 'finish',
}

/**
 * Коды полей, участвующих в валидации отправки (send()).
 * ВАЖНО: строковые значения должны совпадать с prop-enum'ами сущностей
 * (EV_REPORT_PROP.COMMENT = 'comment', EV_PLAN_PROP.NAME = 'name', …),
 * которые появятся в Фазе 4 — тогда сущности переиспользуют эти ключи.
 */
export enum EV_ERROR_CODE {
    COMMENT = 'comment',
    PLAN_NAME = 'name',
    PLAN_TYPE = 'type',
    /** Срок планируемого события: без него задача не создаётся. */
    PLAN_DEADLINE = 'planDeadline',
    POST_FAIL_DATE = 'postFailDate',
    /** Статус «Не ЦА» без выбранного типа. */
    NOT_CA_TYPE = 'notCaType',
    /** Незаполненный обязательный чек-лист типа звонка (CallChecklist). */
    PLAN_CHECKLIST = 'planChecklist',
    /** Не заполнены обязательные пункты отчёта о презентации. */
    PRESENTATION_REPORT = 'presentationReport',
    /** Статус работы недоступен в текущем контексте (продажа без компании). */
    WORK_STATUS = 'workStatus',
    /** Тип клиента не выбран, а портал его требует (requireClientType). */
    CLIENT_TYPE = 'clientType',
    /** Источник продажи не выбран, а портал его требует (requireSaleSource). */
    SALE_SOURCE = 'saleSource',
    CONTACT_NAME = 'contactName',
    CONTACT_PHONE = 'contactPhone',
    CONTACT_EMAIL = 'contactEmail',
    CONTACT_POST = 'contactPost',
}

export type EventCurrentErrors = Record<EV_ERROR_CODE, string>;

export interface SetErrorsPayload {
    isError: boolean;
    errors: EventCurrentErrors;
}

export interface SetFullCompleteStatusPayload {
    status: boolean;
}

export interface SetFinishStatusPayload {
    status: boolean;
    /** Текст финиша; источник — PLANNED_FINISH_TEXT в send-validation. */
    result: string;
}
