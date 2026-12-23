import { describe, expect, it } from 'vitest';
import {
    PORTAL_TIME_ZONE,
    portalShortDateTime,
    portalTimeZone,
} from '../portal-time';

/*
 * Пояс портала по домену (как resolveTimezoneByDomain бэка) и время
 * «дд.ММ чч:мм» по его часам, а не по часам браузера.
 */

describe('portalTimeZone', () => {
    it('gsirk — Иркутск, alfacentr — Новосибирск', () => {
        expect(portalTimeZone('gsirk.bitrix24.ru')).toBe(PORTAL_TIME_ZONE.irkutsk);
        expect(portalTimeZone('alfacentr.bitrix24.ru')).toBe(
            PORTAL_TIME_ZONE.novosibirsk,
        );
    });

    it('остальные порталы — Москва', () => {
        expect(portalTimeZone('garantservisvoronezh.bitrix24.ru')).toBe(
            PORTAL_TIME_ZONE.moscow,
        );
        expect(portalTimeZone('')).toBe(PORTAL_TIME_ZONE.moscow);
    });

    it('домен с пробелами и заглавными — тот же портал', () => {
        expect(portalTimeZone('  GSIRK.bitrix24.ru ')).toBe(PORTAL_TIME_ZONE.irkutsk);
    });
});

describe('portalShortDateTime', () => {
    const iso = '2026-12-23T06:46:01.000Z';

    it('один момент — по часам каждого пояса', () => {
        expect(portalShortDateTime(iso, PORTAL_TIME_ZONE.moscow)).toBe('23.12 09:46');
        expect(portalShortDateTime(iso, PORTAL_TIME_ZONE.novosibirsk)).toBe(
            '23.12 13:46',
        );
        expect(portalShortDateTime(iso, PORTAL_TIME_ZONE.irkutsk)).toBe('23.12 14:46');
    });

    it('переход через полночь — дата по часам портала', () => {
        expect(
            portalShortDateTime('2026-12-22T17:30:00.000Z', PORTAL_TIME_ZONE.irkutsk),
        ).toBe('23.12 01:30');
        expect(
            portalShortDateTime('2026-12-22T21:05:00.000Z', PORTAL_TIME_ZONE.moscow),
        ).toBe('23.12 00:05');
    });

    it('пусто или дата битая — null', () => {
        expect(portalShortDateTime(null, PORTAL_TIME_ZONE.moscow)).toBeNull();
        expect(portalShortDateTime(undefined, PORTAL_TIME_ZONE.moscow)).toBeNull();
        expect(portalShortDateTime('', PORTAL_TIME_ZONE.moscow)).toBeNull();
        expect(portalShortDateTime('мусор', PORTAL_TIME_ZONE.moscow)).toBeNull();
    });
});
