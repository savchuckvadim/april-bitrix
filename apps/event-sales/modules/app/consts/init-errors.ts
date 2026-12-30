/** Код ошибки инициализации «во фрейме Битрикс не отдал пользователя или домен». */
export const NO_FRAME_USER_ERROR = 'nouser';

/** Код ошибки инициализации «рабочая сборка открыта не из Битрикса». */
export const NOT_IN_BITRIX_ERROR = 'notinbitrix';

/** С этими ошибками приложение не запускается: вместо него экран с текстом. */
export const START_ERRORS = [NO_FRAME_USER_ERROR, NOT_IN_BITRIX_ERROR] as const;

export type StartError = (typeof START_ERRORS)[number];
