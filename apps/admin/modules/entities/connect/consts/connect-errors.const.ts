import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';

/** Ошибки ручек раздела, если сервер не ответил по-русски. */
export const CONNECT_ERROR_TEXT: ApiErrorTexts = {
    forbidden: 'Нет прав на раздел «Подключение».',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Сервер ещё не обновлён: подключения на нём недоступны.',
    badRequest: 'Сервер не принял данные — проверьте, что заполнено.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: status => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
};
