export enum EV_COMMUNICATION_STATE_PARTS {
    TYPE = 'type',
    INITIATIVE = 'initiative',
}

// Порядок значений важен: номер по порядку уходит в отчёт как `id`.
export enum COMMUNICATION_TYPE {
    FACE = 'face',
    EDO = 'edo',
    EMAIL = 'mail',
    SS = 'signal',
    CALL = 'call',
}

export enum COMMUNICATION_TYPE_NAME {
    FACE = 'Выезд',
    EDO = 'ЭДО',
    EMAIL = 'Электронная почта',
    SS = 'Сервисный сигнал',
    CALL = 'Телефон',
}

export enum COMMUNICATION_INITIATIVE {
    CLIENT = 'incoming',
    MANAGER = 'outgoing',
}

export enum COMMUNICATION_INITIATIVE_NAMES {
    CLIENT = 'входящий',
    MANAGER = 'исходящий',
}

export type CommunicationCode = COMMUNICATION_TYPE | COMMUNICATION_INITIATIVE;

export interface CommunicationItem<T extends CommunicationCode> {
    id: number;
    code: T;
    name: string;
}

/** Как прошло или пройдёт общение: чем связались и кто начал. */
export interface CommunicationCodes {
    [EV_COMMUNICATION_STATE_PARTS.TYPE]: COMMUNICATION_TYPE;
    [EV_COMMUNICATION_STATE_PARTS.INITIATIVE]: COMMUNICATION_INITIATIVE;
}
