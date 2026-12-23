import { isValid, parseISO } from 'date-fns';

/**
 * Часовой пояс портала и время «23.12 09:45» по его часам — для карточек
 * админки, где бэк отдаёт моменты в UTC (ISO с Z).
 *
 * Карта повторяет бэк: `resolveTimezoneByDomain`
 * (back: libs/shared/src/lib/date/timezone.ts — им пользуется
 * `PortalModel.getTimezone()`): перечисленные домены — свой пояс,
 * остальные — Москва. Появится портал в другом поясе — дописать и здесь
 * (или брать пояс из ответа бэка, когда он начнёт его отдавать).
 */
export const PORTAL_TIME_ZONE = {
    moscow: 'Europe/Moscow',
    novosibirsk: 'Asia/Novosibirsk',
    irkutsk: 'Asia/Irkutsk',
} as const;
export type PortalTimeZone =
    (typeof PORTAL_TIME_ZONE)[keyof typeof PORTAL_TIME_ZONE];

const DOMAIN_TIME_ZONE: Readonly<Record<string, PortalTimeZone>> = {
    'alfacentr.bitrix24.ru': PORTAL_TIME_ZONE.novosibirsk,
    'gsirk.bitrix24.ru': PORTAL_TIME_ZONE.irkutsk,
};

/** Пояс портала по домену; не перечислен — Москва, как у бэка. */
export const portalTimeZone = (domain: string): PortalTimeZone =>
    DOMAIN_TIME_ZONE[domain.trim().toLowerCase()] ?? PORTAL_TIME_ZONE.moscow;

const formatters = new Map<PortalTimeZone, Intl.DateTimeFormat>();

const formatterOf = (timeZone: PortalTimeZone): Intl.DateTimeFormat => {
    const cached = formatters.get(timeZone);
    if (cached) return cached;
    const created = new Intl.DateTimeFormat('ru-RU', {
        timeZone,
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    });
    formatters.set(timeZone, created);
    return created;
};

/**
 * Момент ISO коротко «дд.ММ чч:мм» по часам портала (не браузера); пусто
 * или дата битая — null (подпись «не было» у каждой карточки своя).
 */
export const portalShortDateTime = (
    iso: string | null | undefined,
    timeZone: PortalTimeZone,
): string | null => {
    if (!iso) return null;
    const parsed = parseISO(iso);
    if (!isValid(parsed)) return null;
    const parts = formatterOf(timeZone).formatToParts(parsed);
    const part = (type: Intl.DateTimeFormatPartTypes): string =>
        parts.find(item => item.type === type)?.value ?? '';
    return `${part('day')}.${part('month')} ${part('hour')}:${part('minute')}`;
};
