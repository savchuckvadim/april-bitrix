import { parseUserProviderChoice, type UserProviderChoice } from './user-provider-choice.util';

/**
 * Копия выбора поставщика пользователем в браузере (как у вида наполнения):
 * запасной источник, когда сервер настроек не ответил или настройки там нет,
 * например сессия портала во фрейме не открылась и app-cache отвечает 401.
 * Хранит и время выбора: при входе берётся более свежий выбор. Ключ с доменом
 * и пользователем: два портала и два менеджера в одном браузере не делят
 * запись. Хранилище недоступно (приватный режим, запрет сторонних данных во
 * фрейме) — копии просто нет.
 */
const storageKey = (domain: string, bxUserId: number): string =>
    `konstructor:document-provider:${domain}:${bxUserId}`;

/** Копия выбора; копии нет, она битая или хранилище недоступно — null. */
export const readStoredProviderChoice = (domain: string, bxUserId: number): UserProviderChoice | null => {
    try {
        const raw = localStorage.getItem(storageKey(domain, bxUserId));
        return raw ? parseUserProviderChoice(JSON.parse(raw)) : null;
    } catch {
        return null;
    }
};

export const storeProviderChoice = (domain: string, bxUserId: number, choice: UserProviderChoice): void => {
    try {
        localStorage.setItem(storageKey(domain, bxUserId), JSON.stringify(choice));
    } catch {
        // копия необязательна: выбор есть на сервере настроек
    }
};
