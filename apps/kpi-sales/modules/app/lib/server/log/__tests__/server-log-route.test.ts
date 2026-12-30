import { existsSync } from 'node:fs';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as logsRoute from '@/app/api/admin/logs/route';
import * as appRoute from '@/app/api/bitrix/app/route';

const { logServer } = vi.hoisted(() => ({ logServer: vi.fn() }));
// Настоящий logServer при импорте открывает файл журнала на диске.
vi.mock('@/modules/app/lib/server/log/logServer', () => ({ logServer }));

const APP_ROOT = path.resolve(__dirname, '../../../../../..');

const ENTRY = {
    level: 'error',
    title: 'Отчёт',
    context: 'загрузка',
    message: 'не загрузился',
    domain: 'portal.bitrix24.ru',
    userId: '7',
    payload: { step: 1 },
    timestamp: '2026-12-30T19:00:00.000Z',
};

const post = (url: string, body: string, headers?: HeadersInit) =>
    new Request(`http://localhost${url}`, {
        method: 'POST',
        headers,
        body,
    }) as NextRequest;

describe('журнал сайта: браузер в него только пишет', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        logServer.mockReset();
    });

    it('ручка принимает записи и ничего не отдаёт', () => {
        expect(Object.keys(logsRoute).sort()).toEqual(['POST', 'runtime']);
    });

    it('запись из браузера попадает в журнал сервера один раз', async () => {
        const response = await logsRoute.POST(
            post('/api/admin/logs', JSON.stringify(ENTRY)),
        );

        expect(await response.json()).toEqual({ success: true });
        expect(logServer).toHaveBeenCalledTimes(1);
        expect(logServer).toHaveBeenCalledWith(
            ENTRY.level,
            ENTRY.title,
            ENTRY.context,
            ENTRY.message,
            ENTRY.domain,
            ENTRY.userId,
            ENTRY.payload,
            ENTRY.timestamp,
        );
        // Печатает её сам logServer: вторая копия тела в выводе не нужна.
        expect(console.log).not.toHaveBeenCalled();
    });

    it.each(['app/admin/logs/page.tsx', 'app/api/admin/clear-logs/route.ts'])(
        'страницы и очистки журнала на сайте нет: %s',
        file => {
            expect(existsSync(path.join(APP_ROOT, 'package.json'))).toBe(true);
            expect(existsSync(path.join(APP_ROOT, file))).toBe(false);
        },
    );

    it('открытие из Битрикса: сам запрос в журнал не попадает', async () => {
        const opening = post('/api/bitrix/app', 'AUTH_ID=secret', {
            cookie: 'session=secret',
        });

        const response = await appRoute.POST(opening);
        await appRoute.GET();

        expect(response.status).toBe(303);
        expect(response.headers.get('location')).toMatch(/\/report$/);
        expect(JSON.stringify(logServer.mock.calls)).not.toContain('secret');
        expect(opening.bodyUsed).toBe(false);
        expect(console.log).not.toHaveBeenCalled();
    });
});
