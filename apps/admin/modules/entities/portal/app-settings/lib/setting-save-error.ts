/**
 * Отказ сервера при сохранении настроек, привязанный к настройке.
 *
 * Бэк отклоняет неразбираемый JSON настройки с редактором ответом 400
 * `{ message, setting }`: `setting` — код настройки. По нему ошибка
 * показывается прямо под полем, а не только всплывающим сообщением.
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
    const { setting, message } = data;
    return typeof setting === 'string' && typeof message === 'string'
        ? { setting, message }
        : null;
};
