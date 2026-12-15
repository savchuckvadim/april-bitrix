/**
 * Ошибка ручек планов словами: текст сервера, если он по-русски (сообщения
 * DTO и сервисов бэка — «На портале планы по дням выключены…»), иначе
 * общая фраза; не «Request failed with status code 409».
 */

const CYRILLIC = /[а-яё]/i;

const serverMessage = (error: unknown): string | null => {
    if (!error || typeof error !== 'object') return null;
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === 'object') {
        const message = (data as { message?: unknown }).message;
        if (typeof message === 'string') return message;
        if (Array.isArray(message)) return message.map(String).join('; ');
    }
    const own = (error as { message?: unknown }).message;
    return typeof own === 'string' ? own : null;
};

export const plansErrorText = (error: unknown, fallback: string): string => {
    const message = serverMessage(error);
    return message && CYRILLIC.test(message) ? message : fallback;
};
