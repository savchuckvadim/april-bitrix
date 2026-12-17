import { describe, expect, it } from 'vitest';
import {
    NETWORK_ERROR_TEXT,
    SERVER_ERROR_TEXT,
    requestErrorStatus,
    requestErrorText,
} from '../request-error.util';

const httpError = (status: number | null, message: string, data?: unknown) =>
    Object.assign(new Error(message), {
        isAxiosError: true,
        response: status === null ? undefined : { status, data },
    });

describe('requestErrorText', () => {
    it('текст сервера из тела ответа показывается как есть, и на 409, и на 502', () => {
        const conflict = httpError(409, 'Request failed with status code 409', {
            resultCode: 1,
            message: 'Счёт оплачен, аннулировать нельзя',
        });
        expect(requestErrorText(conflict, 'запасной')).toBe('Счёт оплачен, аннулировать нельзя');
        const gateway = httpError(502, 'Request failed with status code 502', { message: 'Шлюз занят' });
        expect(requestErrorText(gateway, 'запасной')).toBe('Шлюз занят');
    });

    it('список сообщений валидации склеивается через запятую', () => {
        expect(requestErrorText({ response: { status: 400, data: { message: ['а', 'б'] } } }, 'запасной')).toBe('а, б');
    });

    it('сеть без ответа: русский текст, не «Network Error»', () => {
        const text = requestErrorText(httpError(null, 'Network Error'), 'запасной');
        expect(text).toBe(NETWORK_ERROR_TEXT);
        expect(text).not.toMatch(/Network/);
    });

    it('5xx без текста сервера: русский текст, не «Request failed with status code 502»', () => {
        const text = requestErrorText(httpError(502, 'Request failed with status code 502', ''), 'запасной');
        expect(text).toBe(SERVER_ERROR_TEXT);
    });

    it('4xx без текста: запасной текст', () => {
        expect(requestErrorText(httpError(404, 'Request failed with status code 404', {}), 'запасной')).toBe(
            'запасной',
        );
    });

    it('обычная ошибка: её сообщение (текст бэка из конверта), иначе запасной', () => {
        expect(requestErrorText(new Error('Нужен файл шаблона'), 'запасной')).toBe('Нужен файл шаблона');
        expect(requestErrorText(new Error('  '), 'запасной')).toBe('запасной');
        expect(requestErrorText('что-то', 'запасной')).toBe('запасной');
        expect(requestErrorText(null, 'запасной')).toBe('запасной');
    });
});

describe('requestErrorStatus', () => {
    it('статус ответа; без ответа и не-ошибка запроса — null', () => {
        expect(requestErrorStatus(httpError(409, 'x'))).toBe(409);
        expect(requestErrorStatus(httpError(null, 'Network Error'))).toBeNull();
        expect(requestErrorStatus(new Error('x'))).toBeNull();
        expect(requestErrorStatus(undefined)).toBeNull();
    });
});
