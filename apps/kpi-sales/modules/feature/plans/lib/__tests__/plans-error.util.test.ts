import { describe, expect, it } from 'vitest';
import { plansErrorText } from '../plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../plans-by-day.texts';

/*
 * Ошибки ручек планов словами: отказы сервера по праву и периметру — как
 * есть, 401 — «Переоткройте приложение из Битрикс24», остальное — общая
 * фраза, а не «Request failed with status code 403».
 */

const FALLBACK = 'Не удалось сохранить';

const httpError = (status: number, message?: unknown) => ({
    message: `Request failed with status code ${status}`,
    response: { status, data: { resultCode: 1, message } },
});

const PERIMETER =
    'Сотрудник не из ваших отделов продаж — его планы правит руководитель его отдела, руководитель над отделами (ЦУП) или суперпользователь April.';
const COMMON =
    'Норму «для всех» задаёт тот, кто видит всех сотрудников продаж портала: руководитель над отделами (ЦУП), суперпользователь April или руководитель единственного отдела продаж. Задайте нормы своим сотрудникам лично.';
const ACCESS_UNAVAILABLE = 'Не удалось проверить права, повторите позже';

describe('plansErrorText', () => {
    it.each([PERIMETER, COMMON, ACCESS_UNAVAILABLE])(
        '403 с пояснением сервера — текст как есть: «%s»',
        message => {
            expect(plansErrorText(httpError(403, message), FALLBACK)).toBe(
                message,
            );
        },
    );

    it('403 без русского пояснения — «недостаточно прав», не код', () => {
        expect(plansErrorText(httpError(403, 'Forbidden'), FALLBACK)).toBe(
            PLANS_BY_DAY_ERRORS.forbidden,
        );
        expect(plansErrorText(httpError(403), FALLBACK)).toBe(
            PLANS_BY_DAY_ERRORS.forbidden,
        );
    });

    it('401 — переоткрыть приложение, что бы ни прислал сервер', () => {
        expect(plansErrorText(httpError(401, 'Unauthorized'), FALLBACK)).toBe(
            PLANS_BY_DAY_ERRORS.session,
        );
        expect(
            plansErrorText(httpError(401, 'Сессия истекла'), FALLBACK),
        ).toBe(PLANS_BY_DAY_ERRORS.session);
        expect(PLANS_BY_DAY_ERRORS.session).toContain(
            'Переоткройте приложение из Битрикс24',
        );
    });

    it('409 и 400 с русским текстом — как есть, массив — через «;»', () => {
        expect(
            plansErrorText(
                httpError(409, 'На портале планы по дням выключены'),
                FALLBACK,
            ),
        ).toBe('На портале планы по дням выключены');
        expect(
            plansErrorText(
                httpError(400, ['значение не больше', 'дата неверна']),
                FALLBACK,
            ),
        ).toBe('значение не больше; дата неверна');
    });

    it('400 валидации бэка: «Validation failed» и русские пределы в errors — показываем пределы', () => {
        const validation = {
            message: 'Request failed with status code 400',
            response: {
                status: 400,
                data: {
                    resultCode: 1,
                    message: 'Validation failed',
                    errors: [
                        'Значение нормы — не больше 2 147 483 647',
                        'value must not be greater than 2147483647',
                        'Комментарий — не длиннее 255 знаков',
                    ],
                },
            },
        };
        expect(plansErrorText(validation, FALLBACK)).toBe(
            'Значение нормы — не больше 2 147 483 647; Комментарий — не длиннее 255 знаков',
        );
    });

    it('400 вложенного поля: путь «targets.0.» отрезан, одинаковые тексты — один раз', () => {
        const nested = {
            message: 'Request failed with status code 400',
            response: {
                status: 400,
                data: {
                    resultCode: 1,
                    message: 'Validation failed',
                    errors: [
                        'targets.0.План не больше 2 147 483 647',
                        'targets.1.План не больше 2 147 483 647',
                        'targets.1.value must not be greater than 2147483647',
                        'days.12.comment_text.Комментарий — не длиннее 255 знаков',
                    ],
                },
            },
        };
        expect(plansErrorText(nested, FALLBACK)).toBe(
            'План не больше 2 147 483 647; Комментарий — не длиннее 255 знаков',
        );
    });

    it('путь отрезается и в message; «поле: текст» и русский текст без пути — как есть', () => {
        expect(
            plansErrorText(
                httpError(400, 'overrides.3.Дата вне месяца'),
                FALLBACK,
            ),
        ).toBe('Дата вне месяца');
        expect(
            plansErrorText(
                httpError(400, 'validFrom: ожидается день YYYY-MM-DD'),
                FALLBACK,
            ),
        ).toBe('validFrom: ожидается день YYYY-MM-DD');
        expect(
            plansErrorText(httpError(400, 'План — не больше 10'), FALLBACK),
        ).toBe('План — не больше 10');
    });

    it('400 валидации без русских текстов в errors — общая фраза, не код', () => {
        const validation = {
            message: 'Request failed with status code 400',
            response: {
                status: 400,
                data: {
                    resultCode: 1,
                    message: 'Validation failed',
                    errors: ['value must not be greater than 2147483647'],
                },
            },
        };
        expect(plansErrorText(validation, FALLBACK)).toBe(FALLBACK);
    });

    it('400 с русским message (ошибка ввода) — как есть', () => {
        expect(
            plansErrorText(
                httpError(400, 'validFrom: ожидается день YYYY-MM-DD в 2000–2100 годах'),
                FALLBACK,
            ),
        ).toBe('validFrom: ожидается день YYYY-MM-DD в 2000–2100 годах');
    });

    it('английский текст, сеть, не ошибка — общая фраза', () => {
        expect(
            plansErrorText(httpError(400, 'Validation failed'), FALLBACK),
        ).toBe(FALLBACK);
        expect(plansErrorText(new Error('Network Error'), FALLBACK)).toBe(
            FALLBACK,
        );
        expect(plansErrorText(null, FALLBACK)).toBe(FALLBACK);
        expect(plansErrorText('сбой', FALLBACK)).toBe(FALLBACK);
    });
});
