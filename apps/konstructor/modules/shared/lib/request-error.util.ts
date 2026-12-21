/** Ответ сервера об ошибке: наш формат `{ resultCode, message }` и стандартный формат Nest. */
interface ErrorResponseLike {
    status?: unknown;
    data?: { message?: unknown } | null;
}

interface RequestErrorLike {
    isAxiosError?: unknown;
    response?: ErrorResponseLike | null;
}

/** Запасной текст, когда сервер недоступен: сообщение библиотеки («Network Error») менеджеру не показываем. */
export const NETWORK_ERROR_TEXT = 'Нет связи с сервером. Проверьте соединение и повторите.';

/** Запасной текст на ответ 5xx без текста сервера. */
export const SERVER_ERROR_TEXT = 'Сервер временно недоступен. Повторите чуть позже.';

const asRequestError = (error: unknown): RequestErrorLike | null =>
    typeof error === 'object' && error !== null ? (error as RequestErrorLike) : null;

/** Текст причины из тела ответа: строка или список строк валидатора; нет текста — null. */
const serverMessage = (error: RequestErrorLike): string | null => {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (Array.isArray(message)) {
        const joined = message
            .filter((part): part is string => typeof part === 'string' && part.trim() !== '')
            .join(', ');
        if (joined) return joined;
    }
    return null;
};

/** HTTP-статус ответа об ошибке; ответа не было (сеть, отмена) или это не ошибка запроса — null. */
export const requestErrorStatus = (error: unknown): number | null => {
    const status = asRequestError(error)?.response?.status;
    return typeof status === 'number' ? status : null;
};

/**
 * Текст ошибки запроса для менеджера.
 *  1. Текст сервера из тела ответа показывается как есть.
 *  2. Ошибка запроса без ответа (сеть) или ответ 5xx без текста: русский
 *     запасной текст. Английское `error.message` библиотеки («Network Error»,
 *     «Request failed with status code 502») не показывается никогда.
 *  3. Остальные ошибки запроса (4xx без текста): переданный запасной текст.
 *  4. Обычная ошибка (например, бэк ответил HTTP 200 с `resultCode` ошибки и
 *     текстом): её сообщение; без сообщения запасной текст.
 */
export const requestErrorText = (error: unknown, fallback: string): string => {
    const request = asRequestError(error);
    if (!request) return fallback;
    const fromServer = serverMessage(request);
    if (fromServer) return fromServer;

    const status = requestErrorStatus(error);
    if (request.response) return status !== null && status >= 500 ? SERVER_ERROR_TEXT : fallback;
    if (request.isAxiosError === true) return NETWORK_ERROR_TEXT;
    if (error instanceof Error && error.message.trim()) return error.message;
    return fallback;
};
