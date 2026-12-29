import type { Portal } from '../type/portal-type';

/** Живой запрос слепка портала. Неудача — исключение: кэш тогда не трогаем. */
export type PortalSource = (domain: string) => Promise<Portal>;

let portalSource: PortalSource | null = null;

/**
 * Откуда приложение берёт слепок портала.
 *
 * Пакет не знает про клиентов конкретных бэков, поэтому источник задаёт
 * приложение — там же, где адреса серверов (api-provider). Не задан — запрос
 * уходит в Laravel, как раньше: так пока живёт event-service.
 */
export const configurePortalSource = (source: PortalSource | null): void => {
    portalSource = source;
};

export const getPortalSource = (): PortalSource | null => portalSource;
