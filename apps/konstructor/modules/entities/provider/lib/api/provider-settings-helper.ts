import { getAppCache } from '@workspace/nest-konstructor-api';
import { parseUserProviderChoice, type UserProviderChoice } from '../user-provider-choice.util';

/** Пространство центрального кэша настроек (`app_cache.app`) конструктора. */
const APP_CACHE_APP = 'konstructor';
const PROVIDER_KEY = 'document-provider';

/**
 * Поставщик по умолчанию для пользователя — в центральном кэше настроек
 * (Redis + `app_cache`, ключ app + domain + bxUserId + key). Замена легаси
 * Laravel `konstructor/front/provider` (userId → agentId). Запись хранит и
 * время выбора: при входе берётся более свежий из сервера и копии в браузере.
 */
export class ProviderSettingsHelper {
    private api = getAppCache();

    /** null — настройки нет (404), она битая или сервер не ответил (401 без сессии портала, сеть). */
    async readChoice(domain: string, bxUserId: number): Promise<UserProviderChoice | null> {
        try {
            const entry = await this.api.appCacheEntry({
                app: APP_CACHE_APP,
                domain,
                key: PROVIDER_KEY,
                bxUserId,
            });
            return parseUserProviderChoice(entry.data);
        } catch {
            return null;
        }
    }

    async writeChoice(domain: string, bxUserId: number, choice: UserProviderChoice): Promise<void> {
        await this.api.appCacheSet({
            app: APP_CACHE_APP,
            domain,
            key: PROVIDER_KEY,
            bxUserId,
            data: { providerId: choice.providerId, savedAt: choice.savedAt },
        });
    }
}
