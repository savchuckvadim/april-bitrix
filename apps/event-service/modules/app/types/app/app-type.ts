export enum APP_DISPLAY_MODE {
    PUBLIC = 'public',
    ENTITY_CARD = 'entityCard',
    CALL_CARD = 'callCard',
    TIMELINE = 'timeline',
    TASK = 'task',
}

/** Что помешало запуску — текст для человека живёт рядом с экраном ошибки. */
export enum APP_ERROR {
    BITRIX = 'bitrix',
    USER = 'user',
    COMPANY = 'company',
    UNKNOWN = 'unknown',
}
