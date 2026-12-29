import type { Portal } from '@workspace/pbx';

/**
 * Части карты портала, которые читает форма: поля и воронки сделки и поля
 * контакта. Целиком карта в пять раз тяжелее.
 *
 * Добавляете часть — поднимите PORTAL_CACHE_VERSION в пакете pbx: в карте,
 * сохранённой в браузере, её ещё нет.
 */
export const PORTAL_PARTS = [
    'bitrixDeal',
    'contact',
] as const satisfies readonly (keyof Portal)[];

/** Карта в этом объёме: прочитать другую часть компилятор не даст. */
export type ServicePortal = Pick<Portal, (typeof PORTAL_PARTS)[number]>;
