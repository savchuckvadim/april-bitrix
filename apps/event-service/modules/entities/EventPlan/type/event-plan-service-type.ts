export enum EV_SERVICE_PLAN_CODE {
    INFO = 'info',
    INFO_GARANT = 'info_garant',
    COMMER = 'commer',
    PRESENTATION = 'presentation',
    LEARNING_FIRST = 'edu_first',
    LEARNING = 'edu',
    SS = 'signal',
    DOCUMENTS = 'call_doc',
    PERE_LONG = 'pere_long',
    DEBIT = 'call_collect',
    FAIL = 'fail_work',
}

export enum EV_SERVICE_PLAN_NAME {
    INFO = 'Информация',
    INFO_GARANT = 'Информационный звонок Гарант',
    COMMER = 'Ответ на обращение',
    PRESENTATION = 'Презентация',
    LEARNING_FIRST = 'Обучение Первичное',
    LEARNING = 'Обучение',
    SS = 'Сервисный сигнал',
    DOCUMENTS = 'Документы',
    PERE_LONG = 'Общение по продлению',
    DEBIT = 'Дебиторка',
    FAIL = 'Обработка угрозы отказа',
}

export interface EventPlanServiceCall {
    id: number;
    code: EV_SERVICE_PLAN_CODE;
    name: EV_SERVICE_PLAN_NAME;
}

export enum EV_PLAN_SERVICE_PROP {
    NAME = 'name',
    DATE = 'date',
    TYPE = 'type',
    IS_ACTIVE = 'isActive',
    IS_EXPIRED = 'isExpired',
}

/** Поля плана, которые заполняет менеджер. */
export type EditablePlanProp =
    | EV_PLAN_SERVICE_PROP.NAME
    | EV_PLAN_SERVICE_PROP.DATE
    | EV_PLAN_SERVICE_PROP.TYPE;
