/** Где обращения к старым серверам пока остаются и до какого шага. */
export interface LegacyException {
    /** Файл или папка от корня репозитория; папка — со слэшем на конце. */
    path: string;
    reason: string;
}

const EVENT_SERVICE = 'event-service переводится отдельно';
const OLD_CABINET = 'прежние страницы кабинета: решает владелец';
const KONSTRUCTOR = 'типы шаблонов КП: уберёт сессия конструктора';
const DEV_MODE = 'запросы к Битриксу вне фрейма, только разработка';

/**
 * Список только сокращается: шаг сделан — строка отсюда ушла. План и порядок —
 * docs/legacy-removal.tasks.md.
 */
export const LEGACY_EXCEPTIONS: readonly LegacyException[] = [
    { path: 'apps/event-service/', reason: EVENT_SERVICE },
    { path: 'packages/api/src/index.ts', reason: EVENT_SERVICE },
    {
        path: 'packages/api/src/services/april-hook-api.ts',
        reason: EVENT_SERVICE,
    },
    {
        path: 'packages/api/src/services/april-online-api.js',
        reason: EVENT_SERVICE,
    },
    {
        path: 'packages/api/src/services/april-service-event-api.ts',
        reason: EVENT_SERVICE,
    },
    { path: 'packages/api/src/services/bx-api.ts', reason: EVENT_SERVICE },
    { path: 'packages/pbx/src/entities/portal/', reason: EVENT_SERVICE },
    { path: 'packages/ws/src/index.ts', reason: EVENT_SERVICE },

    { path: 'packages/api/src/services/back-api.ts', reason: DEV_MODE },
    { path: 'packages/bitrix/src/core/', reason: DEV_MODE },

    { path: 'apps/konstructor/', reason: KONSTRUCTOR },

    { path: 'packages/nest-api/', reason: OLD_CABINET },
    { path: 'packages/ai-api/', reason: OLD_CABINET },
    { path: 'apps/bitrix/package.json', reason: OLD_CABINET },
    { path: 'apps/bitrix/next.config.ts', reason: OLD_CABINET },
    { path: 'apps/bitrix/app/(product)/bitrix/', reason: OLD_CABINET },
    { path: 'apps/bitrix/app/api/bitrix/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/app/model/thunk/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/ai-materials/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/ai-settings/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/bx-app/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/portal/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/processes/auth/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/shared/api/', reason: OLD_CABINET },
];
