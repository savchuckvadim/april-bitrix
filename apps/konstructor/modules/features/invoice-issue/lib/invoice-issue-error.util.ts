import { requestErrorStatus, requestErrorText } from '@/modules/shared/lib/request-error.util';

/** 409: первый запрос с тем же ключом ещё в работе, повтор вернёт тот же счёт. */
export const ALREADY_RUNNING_TEXT = 'Счёт формируется, нажмите ещё раз через минуту: повтор вернёт тот же счёт';

const FALLBACK_TEXT = 'Не удалось выставить счёт';

/**
 * Текст ошибки выдачи для менеджера: 409 — «формируется, повторите»; 400 и
 * прочие отказы — текст сервера как есть; сеть и 5xx — русский запасной текст.
 */
export const invoiceIssueErrorText = (error: unknown): string =>
    requestErrorStatus(error) === 409 ? ALREADY_RUNNING_TEXT : requestErrorText(error, FALLBACK_TEXT);
