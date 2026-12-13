/**
 * Отказ сервера при сохранении настроек, привязанный к настройке.
 *
 * Бэк отклоняет неразбираемый JSON настройки с редактором ответом 400
 * `{ resultCode, message, setting }` (UserInputException): `setting` — код
 * настройки. По нему ошибка показывается прямо под полем, а не только
 * всплывающим сообщением. На случай ответа в форме валидации текст берётся
 * и из `errors[0]`.
 */
export interface SettingSaveError {
    /** Код настройки (snake_case). */
    setting: string;
    message: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

/** Ошибка запроса (axios) → отказ по настройке; иной сбой — null. */
export const settingSaveErrorOf = (error: unknown): SettingSaveError | null => {
    if (!isRecord(error) || !isRecord(error.response)) return null;
    const data = error.response.data;
    if (!isRecord(data)) return null;
    const { setting, message, errors } = data;
    if (typeof setting !== 'string') return null;
    const text =
        typeof message === 'string' && message.trim()
            ? message
            : Array.isArray(errors) && typeof errors[0] === 'string'
              ? errors[0]
              : null;
    return text ? { setting, message: text } : null;
};
