import { getApiErrorMessage } from './api-error';

/**
 * Ошибка ручки админки словами по-русски: по коду ответа, а текст сервера
 * — только если он по-русски (сообщения DTO и сервисов бэка), не «Request
 * failed with status code 403» и не «Forbidden resource». Тексты — свои у
 * каждого раздела.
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

export const russianApiErrorText = (
    error: unknown,
    texts: ApiErrorTexts,
): string => {
    const server = getApiErrorMessage(error, '');
    const russian = CYRILLIC.test(server) ? server : null;
    const status = statusOf(error);
    if (status === 401) return texts.unauthorized;
    if (status === 403) return texts.forbidden;
    if (russian) return russian;
    if (status === 404) return texts.notFound;
    if (status === 400) return texts.badRequest;
    if (status !== null) return texts.other(status);
    return hasResponse(error) ? texts.unknown : texts.network;
};
