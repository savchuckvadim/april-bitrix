import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';

/** Ошибки ручек «Виджетов приложения», если сервер не ответил по-русски. */
export const APP_WIDGETS_ERROR_TEXT: ApiErrorTexts = {
    forbidden: 'Нет прав на раздел «Виджеты приложения».',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Сервер ещё не обновлён: виджеты на нём недоступны.',
    badRequest: 'Сервер не принял данные — проверьте, что заполнено.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: status => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
};
