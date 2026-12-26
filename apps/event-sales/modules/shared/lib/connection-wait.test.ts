import { describe, expect, it } from 'vitest';
import { shouldWaitForConnection } from './connection-wait';

describe('ожидание восстановления связи', () => {
    it.each([
        '/api/event-sales/flow/status/8a1f0c52-2f0e-4a53-9a55-6f0a3f3f1c11',
        '/api/event-sales/flow/status/op-m1x2-ab12cd34?domain=a.bitrix24.ru',
        '/api/lead-request/card/325519',
    ])('%s — ошибка сразу', url => {
        expect(shouldWaitForConnection({ url })).toBe(false);
    });

    it.each([
        '/api/app-settings/event-sales',
        '/api/questionnaires',
        '/api/badges/version',
        '/api/inn/deal/31077',
        '/api/sales-hooks/operations/op-1',
        // Похожие пути — не та ручка: совпадение полное, а не по началу.
        '/api/event-sales/flow/status',
        '/api/event-sales/flow/status/op-1/log',
        '/v2/api/event-sales/flow/status/op-1',
        '/api/lead-request/card/325519/history',
        undefined,
    ])('%s — ждёт', url => {
        expect(shouldWaitForConnection({ url })).toBe(true);
    });
});
