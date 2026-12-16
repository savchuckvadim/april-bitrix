import { PLANS_HTTP_STATUS } from './plans-by-day.consts';
import { PLANS_BY_DAY_ERRORS } from './plans-by-day.texts';

/**
 * Ошибка ручек планов словами: текст сервера, если он по-русски (отказы
 * по праву и периметру — «Сотрудник не из ваших отделов продаж…»,
 * «Не удалось проверить права, повторите позже», «На портале планы по
 * дням выключены…», пределы значений — показываются как есть), иначе
 * общая фраза; не «Request failed with status code 409». 401 — сессия
 * портала не подтвердилась и после переоткрытия: просим переоткрыть
 * приложение.
 *
 * Ответ 400 валидации бэк (GlobalExceptionFilter) отдаёт как
 * `{ message: 'Validation failed', errors: [...] }`: тексты пределов
 * лежат в `errors`, поэтому смотрим и туда.
 */

const CYRILLIC = /[а-яё]/i;

/**
 * Путь поля, который ValidationPipe Nest ставит перед текстом вложенного
 * поля: «targets.0.План не больше 2 147 483 647». Латиница, цифры и точки,
 * кончается точкой прямо перед первой кириллицей; «validFrom: ожидается…»
 * (двоеточие) — не путь, текст остаётся как есть.
 */
const FIELD_PATH_PREFIX = /^[a-z0-9_$]+(?:\.[a-z0-9_$]+)*\.(?=[а-яё])/i;

/** Текст сервера без ведущего пути поля — человеку только слова. */
const withoutFieldPath = (text: string): string =>
    text.replace(FIELD_PATH_PREFIX, '');

/** HTTP-статус ответа ошибки; ответа нет (сеть) — null. */
const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const status = (error as { response?: { status?: unknown } }).response
        ?.status;
    return typeof status === 'number' ? status : null;
};

/** Строка или массив строк ответа → список текстов. */
const textsOf = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    return Array.isArray(value) ? value.map(String) : [];
};

/**
 * Русские тексты сервера по порядку: `message` тела ответа, `errors`
 * (400 валидации), текст самой ошибки (customAxios кладёт туда `message`
 * конверта с resultCode ошибки). Путь вложенного поля («targets.0.»)
 * отрезан, одинаковые тексты (тот же предел у разных строк) — один раз.
 * Нет русских — null.
 */
const russianServerText = (error: unknown): string | null => {
    if (!error || typeof error !== 'object') return null;
    const data = (error as { response?: { data?: unknown } }).response?.data;
    const body: { message?: unknown; errors?: unknown } =
        data && typeof data === 'object'
            ? (data as { message?: unknown; errors?: unknown })
            : {};
    const sources = [
        textsOf(body.message),
        textsOf(body.errors),
        textsOf((error as { message?: unknown }).message),
    ];
    for (const texts of sources) {
        const russian = texts
            .map(withoutFieldPath)
            .filter(text => CYRILLIC.test(text));
        if (russian.length) return [...new Set(russian)].join('; ');
    }
    return null;
};

export const plansErrorText = (error: unknown, fallback: string): string => {
    const status = statusOf(error);
    if (status === PLANS_HTTP_STATUS.unauthorized) {
        return PLANS_BY_DAY_ERRORS.session;
    }
    const message = russianServerText(error);
    if (message) return message;
    return status === PLANS_HTTP_STATUS.forbidden
        ? PLANS_BY_DAY_ERRORS.forbidden
        : fallback;
};
