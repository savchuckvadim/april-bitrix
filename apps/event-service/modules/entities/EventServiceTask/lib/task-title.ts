import {
    EV_SERVICE_PLAN_CODE,
    EventPlanServiceCall,
} from '@/modules/entities/EventPlan/type/event-plan-service-type';
import {
    EV_TYPE,
    EventTask,
} from '@/modules/entities/EventTask/types/event-task-type';

/** С этих слов начинается заголовок «Тип события: что нужно сделать». */
const TITLE_PREFIXES = [
    'Холодный звонок',
    'Холодный обзвон',
    'Звонок',
    'Презентация',
    'Решение',
    'Оплата',
    'Информация',
    'Информационный звонок Гарант',
    'Ответ на обращение',
    'Обучение',
    'Сервисный сигнал',
    'Документы',
    'Общение по продлению',
    'Дебиторка',
    'Обработка угрозы отказа',
];

const SIGNAL_WORD = 'Сервисный';
const FIRST_LEARNING_WORD = 'Первичное';

/** Задача не из каталога событий сервиса — обычный звонок. */
const UNKNOWN_EVENT = { type: EV_TYPE.CALL, eventType: 'event' };

const getEventType = (
    prefix: string,
    eventTypes: EventPlanServiceCall[],
    isSignal: boolean,
) => {
    if (prefix.includes(FIRST_LEARNING_WORD)) {
        return {
            type: EV_TYPE.LEARNING_FIRST,
            eventType: EV_SERVICE_PLAN_CODE.LEARNING_FIRST,
        };
    }
    if (isSignal || prefix.includes(SIGNAL_WORD)) {
        return { type: EV_TYPE.SS, eventType: EV_SERVICE_PLAN_CODE.SS };
    }
    const event = eventTypes.filter(item => prefix.includes(item.name)).at(-1);
    return event ? { type: event.name, eventType: event.code } : UNKNOWN_EVENT;
};

export const parseTaskTitle = (
    title: string,
    eventTypes: EventPlanServiceCall[],
    isSignal: boolean,
): Pick<EventTask, 'name' | 'type' | 'eventType'> => {
    const [prefix, ...rest] = title.split(':');
    // Второе двоеточие — часть названия: «позвонить в 15:00».
    const subject = rest.join(':').trim();
    const hasKnownPrefix = TITLE_PREFIXES.some(item => prefix.includes(item));

    return {
        ...getEventType(prefix, eventTypes, isSignal),
        // Кроме типа в заголовке ничего нет — без него строка была бы пустой.
        name: (hasKnownPrefix && subject) || title.trim(),
    } as Pick<EventTask, 'name' | 'type' | 'eventType'>;
};
