import { describe, expect, it } from 'vitest';
import type { AprilConnectHealthReport } from '../../model';
import {
    aprilConnectReportView,
    aprilConnectVerdict,
    checkRequestErrorMessage,
    formatDurationMs,
    healthProbeView,
    moscowTime,
    readyCheckTitle,
} from './april-connect-check.util';

const okReport: AprilConnectHealthReport = {
    checkedAt: '2026-12-22T06:00:01Z',
    durationMs: 1234,
    server: 'pay.april-garant.ru',
    configured: true,
    ok: true,
    error: null,
    health: {
        ok: true,
        httpStatus: 200,
        version: '1.4.0',
        serverTime: '2026-12-22T06:00:02Z',
        error: null,
        durationMs: 310,
    },
    ready: {
        ok: true,
        httpStatus: 200,
        checks: [
            { name: 'config', ok: true, detail: null },
            { name: 'db', ok: true, detail: null },
            { name: 'yookassa', ok: true, detail: null },
        ],
        error: null,
        durationMs: 920,
    },
};

describe('проверка сервера оплат: время и длительность', () => {
    it('время — по Москве с пометкой МСК', () => {
        expect(moscowTime('2026-12-22T06:00:01Z')).toBe('22.12.2026, 09:00:01 МСК');
    });

    it('не дата — строка как прислал сервер', () => {
        expect(moscowTime('вчера')).toBe('вчера');
    });

    it('длительность: до секунды в мс, дальше в секундах с одним знаком', () => {
        expect(formatDurationMs(850)).toBe('850 мс');
        expect(formatDurationMs(1234)).toBe('1,2 с');
        expect(formatDurationMs(20000)).toBe('20 с');
    });
});

describe('проверка сервера оплат: итог', () => {
    it('всё зелёное — в порядке', () => {
        expect(aprilConnectVerdict(okReport)).toEqual({ tone: 'success', label: 'в порядке' });
    });

    it('ключ не задан — отдельный итог, предупреждение', () => {
        expect(aprilConnectVerdict({ ok: false, configured: false })).toEqual({
            tone: 'warning',
            label: 'ключ не задан',
        });
    });

    it('ключ задан, проверка не прошла — сбой', () => {
        expect(aprilConnectVerdict({ ok: false, configured: true }).tone).toBe('destructive');
    });
});

describe('проверка сервера оплат: строки отчёта', () => {
    it('известные проверки — по-русски с именем сервера, неизвестные как есть', () => {
        expect(readyCheckTitle('yookassa')).toBe('ЮKassa (yookassa)');
        expect(readyCheckTitle('redis')).toBe('redis');
    });

    it('health: версия, время сервера по Москве, HTTP-код, длительность', () => {
        const view = healthProbeView(okReport.health);
        expect(view.status).toBe('в порядке');
        expect(view.facts).toBe(
            'версия 1.4.0 · время сервера 22.12.2026, 09:00:02 МСК · HTTP 200 · 310 мс',
        );
        expect(view.error).toBeNull();
    });

    it('health без ответа — «ответа нет» и причина', () => {
        const view = healthProbeView({
            ok: false,
            httpStatus: null,
            version: null,
            serverTime: null,
            error: 'сервер не ответил за 8 с',
            durationMs: 16000,
        });
        expect(view.tone).toBe('destructive');
        expect(view.facts).toBe('ответа нет · 16 с');
        expect(view.error).toBe('сервер не ответил за 8 с');
    });

    it('полный отчёт: сервер, время, проверки ready в порядке сервера', () => {
        const view = aprilConnectReportView(okReport);
        expect(view.server).toBe('pay.april-garant.ru');
        expect(view.checkedAt).toBe('проверено 22.12.2026, 09:00:01 МСК, заняло 1,2 с');
        expect(view.reason).toBeNull();
        expect(view.checks.map((check) => check.name)).toEqual(['config', 'db', 'yookassa']);
    });

    it('упавшая проверка ready — сбой с пояснением сервера', () => {
        const view = aprilConnectReportView({
            ...okReport,
            ok: false,
            ready: {
                ...okReport.ready,
                ok: false,
                httpStatus: 503,
                error: 'упала проверка yookassa',
                checks: [{ name: 'yookassa', ok: false, detail: 'shop_id не найден' }],
            },
        });
        expect(view.verdict.tone).toBe('destructive');
        expect(view.ready?.facts).toBe('HTTP 503 · 920 мс');
        expect(view.checks[0]).toEqual({
            name: 'yookassa',
            title: 'ЮKassa (yookassa)',
            tone: 'destructive',
            status: 'сбой',
            detail: 'shop_id не найден',
        });
    });

    it('ключ не задан — сервер не опрашивался, строк опроса нет', () => {
        const view = aprilConnectReportView({
            ...okReport,
            ok: false,
            configured: false,
            error: 'ключ APRIL_CONNECT_PAY_API_KEY не задан',
        });
        expect(view.reason).toBe('ключ APRIL_CONNECT_PAY_API_KEY не задан');
        expect(view.reasonTone).toBe('warning');
        expect(view.health).toBeNull();
        expect(view.ready).toBeNull();
        expect(view.checks).toEqual([]);
    });

    it('адрес не прочитан — сбой и подпись вместо сервера', () => {
        const view = aprilConnectReportView({
            ...okReport,
            ok: false,
            server: null,
            error: 'адрес сервера отклонён',
        });
        expect(view.server).toBe('адрес не прочитан');
        expect(view.reasonTone).toBe('destructive');
        expect(view.health).toBeNull();
    });
});

describe('проверка сервера оплат: сбой самого запроса', () => {
    it('таймаут axios — понятная причина по-русски', () => {
        const timeout = { code: 'ECONNABORTED', message: 'timeout of 30000ms exceeded' };
        expect(checkRequestErrorMessage(timeout)).toBe(
            'Ответ не пришёл за 30 с. Повторите проверку позже.',
        );
    });

    it('сеть — запрос не дошёл до сервера админки', () => {
        const network = { code: 'ERR_NETWORK', message: 'Network Error' };
        expect(checkRequestErrorMessage(network)).toMatch(/не дошёл до сервера админки/);
    });

    it('ответ бэка с ошибкой — его сообщение', () => {
        expect(
            checkRequestErrorMessage({ response: { data: { message: 'Нет доступа' } } }),
        ).toBe('Нет доступа');
    });
});
