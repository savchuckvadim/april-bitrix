import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_CONTACT_PROP } from '@/modules/entities/EventContact/type/event-contact-type';
import { EV_DEAL_PROP } from '@/modules/entities/EventDeal/type/event-deal-type';

/** Подписи под незаполненными полями; пустая строка — ошибки нет. */
export interface EventErrors {
    [EV_REPORT_PROP.COMMENT]: string;
    [EV_PLAN_SERVICE_PROP.NAME]: string;
    [EV_PLAN_SERVICE_PROP.DATE]: string;
    [EV_CONTACT_PROP.NAME]: string;
    [EV_CONTACT_PROP.PHONE]: string;
    [EV_CONTACT_PROP.EMAIL]: string;
    [EV_CONTACT_PROP.POST]: string;
    [EV_DEAL_PROP.CONTRACT_START]: string;
    [EV_DEAL_PROP.CONTRACT_END]: string;
}

export type ErrorsCode = keyof EventErrors;

/** Поля самого отчёта: ошибки нового контакта видны в его окне. */
const REPORT_FIELD_NAMES: Partial<Record<ErrorsCode, string>> = {
    [EV_REPORT_PROP.COMMENT]: 'комментарий',
    [EV_PLAN_SERVICE_PROP.NAME]: 'название',
    [EV_PLAN_SERVICE_PROP.DATE]: 'дату и время звонка',
    [EV_DEAL_PROP.CONTRACT_START]: 'дату начала договора',
    [EV_DEAL_PROP.CONTRACT_END]: 'дату окончания договора',
};

export const getEmptyErrors = (): EventErrors => ({
    [EV_REPORT_PROP.COMMENT]: '',
    [EV_PLAN_SERVICE_PROP.NAME]: '',
    [EV_PLAN_SERVICE_PROP.DATE]: '',
    [EV_CONTACT_PROP.NAME]: '',
    [EV_CONTACT_PROP.PHONE]: '',
    [EV_CONTACT_PROP.EMAIL]: '',
    [EV_CONTACT_PROP.POST]: '',
    [EV_DEAL_PROP.CONTRACT_START]: '',
    [EV_DEAL_PROP.CONTRACT_END]: '',
});

export const hasErrors = (errors: EventErrors): boolean =>
    Object.values(errors).some(Boolean);

/** Что не заполнено, одной строкой: само поле может быть не на виду. */
export const getMissingFieldsText = (errors: EventErrors): string => {
    const names = Object.entries(REPORT_FIELD_NAMES)
        .filter(([code]) => errors[code as ErrorsCode])
        .map(([, name]) => name);

    return names.length ? `Заполните: ${names.join(', ')}` : '';
};
