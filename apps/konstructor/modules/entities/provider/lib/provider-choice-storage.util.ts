/**
 * Копия выбора поставщика пользователем в браузере (как у вида наполнения):
 * запасной источник, когда сервер настроек не ответил или настройки там нет,
 * например сессия портала во фрейме не открылась и app-cache отвечает 401.
 * Ключ с доменом и пользователем: два портала и два менеджера в одном браузере
 * не делят запись. Хранилище недоступно (приватный режим, запрет сторонних
 * данных во фрейме) — копии просто нет.
 */
const storageKey = (domain: string, bxUserId: number): string =>
    `konstructor:document-provider:${domain}:${bxUserId}`;

/** Id поставщика из копии в браузере; копии нет или хранилище недоступно — null. */
export const readStoredProviderId = (domain: string, bxUserId: number): string | null => {
    try {
        const raw = localStorage.getItem(storageKey(domain, bxUserId))?.trim();
        return raw ? raw : null;
    } catch {
        return null;
    }
};

export const storeProviderId = (domain: string, bxUserId: number, providerId: string): void => {
    try {
        localStorage.setItem(storageKey(domain, bxUserId), providerId);
    } catch {
        // копия необязательна: выбор есть на сервере настроек
    }
};
