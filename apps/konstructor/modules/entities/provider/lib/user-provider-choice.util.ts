/**
 * Выбор поставщика пользователем (дефолт для новых сделок): id и когда выбран
 * (мс). Записи без времени (до 23.12.2026) — время 0: любая запись со
 * временем новее.
 */
export interface UserProviderChoice {
    providerId: string;
    savedAt: number;
}

/** Запись выбора из app-cache или из копии в браузере; битая — null. */
export const parseUserProviderChoice = (value: unknown): UserProviderChoice | null => {
    if (typeof value !== 'object' || value === null) return null;
    const { providerId, savedAt } = value as { providerId?: unknown; savedAt?: unknown };
    if (typeof providerId !== 'string' || !providerId.trim()) return null;
    return {
        providerId: providerId.trim(),
        savedAt: typeof savedAt === 'number' && Number.isFinite(savedAt) ? savedAt : 0,
    };
};

/**
 * Какой выбор пользователя взять при входе: более свежий из сервера и копии в
 * браузере. Сервер не ответил или пуст — копия; одинаково свежие — сервер.
 */
export const pickUserProviderChoice = (
    server: UserProviderChoice | null,
    local: UserProviderChoice | null,
): UserProviderChoice | null => {
    if (!server) return local;
    if (!local) return server;
    return local.savedAt > server.savedAt ? local : server;
};
