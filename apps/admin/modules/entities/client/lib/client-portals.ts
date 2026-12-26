/** Портал в строке клиента: домен и чего не хватает его владельцу. */
export interface ClientPortalItem {
    portalId: number;
    domain: string;
    /** Отметка о владельце; всё в порядке или не знаем — `null`. */
    ownerMark: string | null;
}

/** То из портала, что нужно списку клиентов. */
interface ListedPortal {
    id: number;
    domain?: string | null;
    client_id?: number | null;
}

/**
 * Порталы по организациям. Отметки приходят с доски подключений: она не
 * загрузилась — их просто нет, список работает как раньше.
 */
export const portalsByClient = (
    portals: readonly ListedPortal[],
    ownerMarks: ReadonlyMap<number, string>,
): ReadonlyMap<number, ClientPortalItem[]> => {
    const byClient = new Map<number, ClientPortalItem[]>();
    portals.forEach(({ id, domain, client_id: clientId }) => {
        if (!clientId || !domain) return;
        const item: ClientPortalItem = {
            portalId: id,
            domain,
            ownerMark: ownerMarks.get(id) ?? null,
        };
        byClient.set(clientId, [...(byClient.get(clientId) ?? []), item]);
    });
    return byClient;
};
