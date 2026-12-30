import { afterAll, describe, expect, it } from 'vitest';
import { redis } from '../redis';

describe('redis конструктора', () => {
    afterAll(() => redis.disconnect());

    it('не подключается при загрузке модуля', () => {
        // wait — ioredis ждёт первой команды; без lazyConnect было бы connecting
        expect(redis.status).toBe('wait');
    });
});
