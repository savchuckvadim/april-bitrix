import { getApiErrorMessage } from './api-error';

/**
 * Ошибка ручки админки словами по-русски: по коду ответа, а текст сервера
 * — только если он по-русски (сообщения DTO и сервисов бэка), не «Request
 * failed with status code 403» и не «Forbidden resource». Тексты — свои у
 * каждого раздела.
 *
 * Отказ 400 бэк отдаёт конвертом `{ resultCode: 1, message: 'Validation
 * failed', errors: ['<причина по-русски>'] }` (GlobalExceptionFilter):
 * причина — в `errors`, а не в `message`.
 */
export interface ApiErrorTexts {
    forbidden: string;
    unauthorized: string;
    notFound: string;
    badRequest: string;
    network: string;
    other: (status: number) => string;
    unknown: string;
}

const CYRILLIC = /[а-яё]/i;

const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const response = (error as { response?: { status?: unknown } }).response;
    return typeof response?.status === 'number' ? response.status : null;
};

const hasResponse = (error: unknown): boolean =>
    !!error &&
    typeof error === 'object' &&
    (error as { response?: unknown }).response !== undefined;

/** Первая русская причина из `errors` конверта ответа (массив или строка). */
const russianReasonOf = (error: unknown): string | null => {
    if (!error || typeof error !== 'object') return null;
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (!data || typeof data !== 'object') return null;
    const errors = (data as { errors?: unknown }).errors;
    const list = Array.isArray(errors) ? errors : [errors];
    const found = list.find(
        (item): item is string =>
            typeof item === 'string' && CYRILLIC.test(item),
    );
    return found?.trim() || null;
};

/** Текст сервера по-русски: причина из `errors`, иначе `message`; нет — null. */
const russianServerText = (error: unknown): string | null => {
    const reason = russianReasonOf(error);
    if (reason) return reason;
    const message = getApiErrorMessage(error, '');
    return CYRILLIC.test(message) ? message : null;
};

export const russianApiErrorText = (
    error: unknown,
    texts: ApiErrorTexts,
): string => {
    const russian = russianServerText(error);
    const status = statusOf(error);
    if (status === 401) return texts.unauthorized;
    if (status === 403) return texts.forbidden;
    if (russian) return russian;
    if (status === 404) return texts.notFound;
    if (status === 400) return texts.badRequest;
    if (status !== null) return texts.other(status);
    return hasResponse(error) ? texts.unknown : texts.network;
};
