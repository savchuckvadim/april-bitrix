import { PLANS_HTTP_STATUS } from './plans-by-day.consts';
import { PLANS_BY_DAY_ERRORS } from './plans-by-day.texts';

/**
 * Ошибка ручек планов словами: текст сервера, если он по-русски (отказы
 * по праву и периметру — «Сотрудник не из ваших отделов продаж…»,
 * «Не удалось проверить права, повторите позже», «На портале планы по
 * дням выключены…» — показываются как есть), иначе общая фраза; не
 * «Request failed with status code 409». 401 — сессия портала не
 * подтвердилась и после переоткрытия: просим переоткрыть приложение.
 */

const CYRILLIC = /[а-яё]/i;

/** HTTP-статус ответа ошибки; ответа нет (сеть) — null. */
const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const status = (error as { response?: { status?: unknown } }).response
        ?.status;
    return typeof status === 'number' ? status : null;
};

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
    const status = statusOf(error);
    if (status === PLANS_HTTP_STATUS.unauthorized) {
        return PLANS_BY_DAY_ERRORS.session;
    }
    const message = serverMessage(error);
    if (message && CYRILLIC.test(message)) return message;
    return status === PLANS_HTTP_STATUS.forbidden
        ? PLANS_BY_DAY_ERRORS.forbidden
        : fallback;
};
