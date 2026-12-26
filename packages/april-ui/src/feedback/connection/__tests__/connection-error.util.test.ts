import { describe, expect, it } from 'vitest';
import { isConnectionError, isTimeoutError } from '../connection-error.util';
import { requestError } from './fake-instance';

const abortedConfig = () => {
    const controller = new AbortController();
    controller.abort();
    return { signal: controller.signal };
};

describe('isConnectionError', () => {
    it.each<[string, unknown, boolean]>([
        ['сеть недоступна', requestError({}, { code: 'ERR_NETWORK' }), true],
        ['таймаут', requestError({}, { code: 'ECONNABORTED' }), true],
        ['таймаут fetch', requestError({}, { code: 'ETIMEDOUT' }), true],
        ['502', requestError({}, { status: 502 }), true],
        ['503', requestError({}, { status: 503 }), true],
        ['504', requestError({}, { status: 504 }), true],
        ['500', requestError({}, { status: 500 }), false],
        ['401', requestError({}, { status: 401 }), false],
        ['404', requestError({}, { status: 404 }), false],
        ['отмена по коду', requestError({}, { code: 'ERR_CANCELED' }), false],
        ['отмена по имени', requestError({}, { name: 'CanceledError' }), false],
        ['сигнал запроса отменён', requestError(abortedConfig()), false],
        // Ответа нет и у обычных исключений — обрывом связи они не являются.
        ['ошибка в коде', new TypeError('x is not a function'), false],
        ['ошибка из customAxios', new Error('Backend error /api/x'), false],
        ['строка', 'Network Error', false],
        ['null', null, false],
        ['undefined', undefined, false],
    ])('%s → %s', (_, error, expected) => {
        expect(isConnectionError(error)).toBe(expected);
    });
});

describe('isTimeoutError', () => {
    it.each<[string, Parameters<typeof requestError>[1], boolean]>([
        ['ECONNABORTED', { code: 'ECONNABORTED' }, true],
        ['ETIMEDOUT', { code: 'ETIMEDOUT' }, true],
        ['504', { status: 504, code: 'ERR_BAD_RESPONSE' }, true],
        ['сеть недоступна', { code: 'ERR_NETWORK' }, false],
        ['502', { status: 502, code: 'ERR_BAD_RESPONSE' }, false],
        ['503', { status: 503, code: 'ERR_BAD_RESPONSE' }, false],
        ['без кода и ответа', {}, false],
    ])('%s → %s', (_, details, expected) => {
        const error = requestError({}, details);

        expect(isConnectionError(error) && isTimeoutError(error)).toBe(
            expected,
        );
    });
});
