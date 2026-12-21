import { describe, expect, it } from 'vitest';
import { invoiceIssueErrorText, ALREADY_RUNNING_TEXT } from '../invoice-issue-error.util';
import { isRetryableFailure, pickOperationSlot, requestFingerprint } from '../operation-id.util';

const httpError = (status: number, message?: string) => ({
    isAxiosError: true,
    response: { status, data: message ? { message } : null },
});
const networkError = { isAxiosError: true };

describe('ключ операции', () => {
    it('первое нажатие получает новый ключ', () => {
        expect(pickOperationSlot(null, 'a', () => 'id-1')).toEqual({ id: 'id-1', fingerprint: 'a' });
    });

    it('повтор того же тела после обрыва берёт прежний ключ', () => {
        const slot = { id: 'id-1', fingerprint: 'a' };
        expect(pickOperationSlot(slot, 'a', () => 'id-2')).toBe(slot);
    });

    it('тело изменилось: ключ новый, иначе сервер вернул бы чужой прежний ответ', () => {
        expect(pickOperationSlot({ id: 'id-1', fingerprint: 'a' }, 'b', () => 'id-2')).toEqual({
            id: 'id-2',
            fingerprint: 'b',
        });
    });

    it('отпечаток не зависит от полей-часов, которые адаптер ставит заново при каждой сборке', () => {
        expect(requestFingerprint({ contract: { created_at: '2026-12-21T07:46:29.968Z', name: 'a' } })).toBe(
            requestFingerprint({ contract: { created_at: '2026-12-21T07:46:29.972Z', name: 'a' } }),
        );
    });

    it('отпечаток не зависит от самого ключа', () => {
        expect(requestFingerprint({ operationId: 'x', dealId: 1 })).toBe(
            requestFingerprint({ operationId: 'y', dealId: 1 }),
        );
        expect(requestFingerprint({ operationId: 'x', dealId: 1 })).not.toBe(
            requestFingerprint({ operationId: 'x', dealId: 2 }),
        );
    });
});

describe('повтор после ошибки', () => {
    it('сеть, 5xx и 409 повторяются с тем же ключом, отказы 4xx нет', () => {
        expect(isRetryableFailure(networkError)).toBe(true);
        expect(isRetryableFailure(httpError(502))).toBe(true);
        expect(isRetryableFailure(httpError(400, 'нет нумератора'))).toBe(false);
        expect(isRetryableFailure(httpError(409))).toBe(true);
    });
});

describe('текст ошибки', () => {
    it('409: нажмите ещё раз, повтор вернёт тот же счёт', () => {
        expect(invoiceIssueErrorText(httpError(409, 'Duplicate'))).toBe(ALREADY_RUNNING_TEXT);
    });

    it('400: текст сервера как есть', () => {
        expect(invoiceIssueErrorText(httpError(400, 'У поставщика нет нумератора счетов'))).toBe(
            'У поставщика нет нумератора счетов',
        );
    });

    it('сеть и 5xx: русские запасные тексты', () => {
        expect(invoiceIssueErrorText(networkError)).toMatch(/Нет связи/);
        expect(invoiceIssueErrorText(httpError(503))).toMatch(/временно недоступен/);
    });
});
