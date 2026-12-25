import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';

/** Ошибки ручек «Подключения», если сервер не ответил по-русски. */
export const CONNECTION_ERROR_TEXT: ApiErrorTexts = {
    forbidden: 'Нет прав на раздел «Подключение».',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Портал не найден.',
    badRequest: 'Сервер не принял данные — проверьте, что заполнено.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: status => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
};
