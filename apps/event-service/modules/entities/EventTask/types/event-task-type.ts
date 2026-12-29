import type { BXTask } from '@workspace/bx';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
} from '@/modules/features/Communication/type/communications-type';

export interface EventTask extends BXTask {
    name: string;
    type: EV_TYPE;
    isExpired: 'no' | 'almost' | 'yes';
    eventType: EV_SERVICE_PLAN_CODE;
    /** Сервис их не заполняет, но в отчёте бэк ждёт оба поля. */
    presentation: null;
    dealBase: null;
    initiative?: COMMUNICATION_INITIATIVE;
    communicationType?: COMMUNICATION_TYPE;
}

export enum EV_TYPE {
    CALL = 'Звонок',
    PRES = 'Презентация',
    INFO = 'Информация',
    INFO_GARANT = 'Информационный звонок Гарант',
    COMMER = 'Ответ на обращение',
    LEARNING_FIRST = 'Обучение Первичное',
    LEARNING = 'Обучение',
    SS = 'Сервисный сигнал',
    DOCUMENTS = 'Документы',
    PERE_LONG = 'Общение по продлению',
    DEBIT = 'Дебиторка',
    FAIL = 'Обработка угрозы отказа',
}
