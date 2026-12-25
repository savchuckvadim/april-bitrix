/**
 * Разбор адреса админки на флаги разделов.
 *
 * Вынесено из `useDeepRouting` чистой функцией намеренно: раздел портала
 * вычисляется сравнением сегментов пути, и каждый новый раздел (`keys`,
 * `app-settings`, `questionnaires`, …) обязан попасть сразу в ДВА места —
 * в свой флаг и в список исключений `isPortalDetail`. Забытое исключение
 * не ломает сборку, оно тихо оставляет на новом экране навигацию карточки
 * портала. Тесты на чистую функцию ловят это до релиза.
 */

/** Флаги текущего маршрута: какой раздел админки открыт. */
export interface DeepRoute {
    isGarant: boolean;
    isPortal: boolean;
    isClient: boolean;
    /** Страницы под адресом `/marketplace/*`. */
    isMarketplace: boolean;
    /**
     * Раздел «Подключение»: своя страница `/connect` и старые страницы
     * маркетплейса — они живут в этом же разделе под прежними адресами.
     */
    isConnect: boolean;
    isPortalList: boolean;
    isPortalGarant: boolean;
    isPortalPbx: boolean;
    isPortalKeys: boolean;
    isPortalAiSettings: boolean;
    isPortalAppSettings: boolean;
    /** Раздел «Анкеты» карточки портала. */
    isPortalQuestionnaires: boolean;
    /** Раздел «Бейджики» карточки портала. */
    isPortalBadges: boolean;
    isPortalVendorSuperUsers: boolean;
    /** Раздел «Кабинет» карточки портала (кабинет клиента, 07.11.2026). */
    isPortalCabinet: boolean;
    /** Раздел «Подключение» карточки портала: шаги подключения к April. */
    isPortalConnection: boolean;
    /** Раздел «Сотрудники» карточки портала: люди, доступы и рассылки. */
    isPortalPeople: boolean;
    /** Раздел «Возможности» карточки портала: что умеет приложение и что нужно. */
    isPortalFeatures: boolean;
    isPortalProvider: boolean;
    portalId: string;
    /** Карточка портала: портал открыт, но ни один его раздел не выбран. */
    isPortalDetail: boolean;
    isDashboard: boolean;
    isStatistics: boolean;
    isPortalStatistics: boolean;
    isEvent: boolean;
    isKonstructor: boolean;
    isAiKnowledge: boolean;
    /** Раздел «AI-аналитика ОП» (верхний уровень, вне портала). */
    isAiAnalytics: boolean;
    /** Экран «Аудит данных» раздела AI-аналитики. */
    isAiAnalyticsAudit: boolean;
    /** Экран «Модель и обратная связь» раздела AI-аналитики. */
    isAiAnalyticsModel: boolean;
    /** Экран «Путеводитель» раздела AI-аналитики. */
    isAiAnalyticsGuide: boolean;
    isPortalEvent: boolean;
    isPortalKonstructor: boolean;
    isStatisticsTranscription: boolean;
    isStatisticsAi: boolean;
    /** Расход на распознавание по всем порталам (`/statistics/transcription-spend`). */
    isStatisticsTranscriptionSpend: boolean;
    isPortalStatisticsTranscription: boolean;
    isPortalStatisticsAi: boolean;
    /** Расход портала на распознавание (`/portal/:id/statistics/transcription-spend`). */
    isPortalStatisticsTranscriptionSpend: boolean;
    /** Раздел «Хуки и автоматика» верхнего уровня (`/hooks`). */
    isHooks: boolean;
    /** «Хуки и автоматика» карточки портала (`/portal/:id/hooks`). */
    isPortalHooks: boolean;
    /** «Импорт данных» карточки портала (`/portal/:id/data-import`): поля загрузки клиентов kpi-sales. */
    isPortalDataImport: boolean;
    /** Раздел «Поддержка клиентов» (`/support`). */
    isSupport: boolean;
    /** Раздел «Журналы» (`/logs`): журналы всех приложений из ClickHouse. */
    isLogs: boolean;
    /** Раздел «База данных» (`/database`): размеры таблиц и очистка мёртвых. */
    isDatabase: boolean;
    /**
     * Раздел «Настройки приложения» (`/settings`): прокси за рубеж и ключи
     * AI, Google-таблицы KPI порталов (`/settings/kpi-sheets`).
     */
    isSettings: boolean;
    /** Раздел «КП на год» (`/renewal-offer`): персональные ссылки клиентам. */
    isRenewalOffer: boolean;
    /** Раздел «Сайт» (`/site`): картинки и видео страниц сайта April. */
    isSite: boolean;
}

/**
 * Флаги разделов по пути и id портала из параметров маршрута.
 *
 * Сегменты считаются от корня: `/portal/42/questionnaires` — это
 * `['', 'portal', '42', 'questionnaires']`, поэтому раздел портала всегда
 * лежит в третьем индексе, а вложенный экран статистики — в четвёртом.
 */
export const resolveDeepRoute = (
    pathname: string,
    portalId: string,
): DeepRoute => {
    const segments = (pathname ?? '').split('/');
    const root = segments[1];
    const second = segments[2];
    const portalSection = segments[3];
    const portalSubSection = segments[4];

    const isGarant = root === 'garant';
    const isPortal = root === 'portal';
    const isClient = root === 'client';
    const isMarketplace = root === 'marketplace';
    const isConnect = root === 'connect' || isMarketplace;
    const isDashboard = root === 'dashboard';
    const isStatistics = root === 'statistics';
    const isEvent = root === 'event';
    const isKonstructor = root === 'konstructor';
    const isAiKnowledge = root === 'ai-knowledge';
    const isAiAnalytics = root === 'ai-analytics';
    const isAiAnalyticsAudit = isAiAnalytics && second === 'audit';
    const isAiAnalyticsModel = isAiAnalytics && second === 'model';
    const isAiAnalyticsGuide = isAiAnalytics && second === 'guide';
    const isHooks = root === 'hooks';
    const isSupport = root === 'support';
    const isLogs = root === 'logs';
    const isDatabase = root === 'database';
    const isSettings = root === 'settings';
    const isRenewalOffer = root === 'renewal-offer';
    const isSite = root === 'site';
    const isPortalList = isPortal && second === 'list';

    const isPortalGarant = isPortal && portalSection === 'garant';
    const isPortalPbx = isPortal && portalSection === 'pbx';
    const isPortalKeys = isPortal && portalSection === 'keys';
    const isPortalAiSettings = isPortal && portalSection === 'ai-settings';
    const isPortalAppSettings = isPortal && portalSection === 'app-settings';
    const isPortalQuestionnaires =
        isPortal && portalSection === 'questionnaires';
    const isPortalBadges = isPortal && portalSection === 'badges';
    const isPortalVendorSuperUsers =
        isPortal && portalSection === 'vendor-super-users';
    const isPortalCabinet = isPortal && portalSection === 'cabinet';
    const isPortalConnection = isPortal && portalSection === 'connection';
    const isPortalPeople = isPortal && portalSection === 'people';
    const isPortalFeatures = isPortal && portalSection === 'features';
    const isPortalProvider = isPortal && portalSection === 'provider';
    const isPortalStatistics = isPortal && portalSection === 'statistics';
    const isPortalKonstructor = isPortal && portalSection === 'konstructor';
    const isPortalEvent = isPortal && portalSection === 'event';
    const isPortalHooks = isPortal && portalSection === 'hooks';
    const isPortalDataImport = isPortal && portalSection === 'data-import';

    // Карточка портала — это «портал без раздела»: каждый новый раздел
    // обязан быть исключением, иначе он получит навигацию карточки.
    const isPortalDetail = Boolean(
        isPortal &&
            portalId &&
            !isPortalGarant &&
            !isPortalPbx &&
            !isPortalKeys &&
            !isPortalAiSettings &&
            !isPortalAppSettings &&
            !isPortalQuestionnaires &&
            !isPortalBadges &&
            !isPortalVendorSuperUsers &&
            !isPortalCabinet &&
            !isPortalConnection &&
            !isPortalPeople &&
            !isPortalFeatures &&
            !isPortalProvider &&
            !isPortalKonstructor &&
            !isPortalHooks &&
            !isPortalDataImport,
    );

    const isStatisticsTranscription = isStatistics && second === 'transcription';
    const isStatisticsAi = isStatistics && second === 'ai';
    const isStatisticsTranscriptionSpend =
        isStatistics && second === 'transcription-spend';

    const isPortalStatisticsTranscription =
        isPortalStatistics && portalSubSection === 'transcription';
    const isPortalStatisticsAi =
        isPortalStatistics && portalSubSection === 'ai';
    const isPortalStatisticsTranscriptionSpend =
        isPortalStatistics && portalSubSection === 'transcription-spend';

    return {
        isGarant,
        isPortal,
        isClient,
        isMarketplace,
        isConnect,
        isPortalList,
        isPortalGarant,
        isPortalPbx,
        isPortalKeys,
        isPortalAiSettings,
        isPortalAppSettings,
        isPortalQuestionnaires,
        isPortalBadges,
        isPortalVendorSuperUsers,
        isPortalCabinet,
        isPortalConnection,
        isPortalPeople,
        isPortalFeatures,
        isPortalProvider,
        portalId,
        isPortalDetail,
        isDashboard,
        isStatistics,
        isPortalStatistics,
        isEvent,
        isKonstructor,
        isAiKnowledge,
        isAiAnalytics,
        isAiAnalyticsAudit,
        isAiAnalyticsModel,
        isAiAnalyticsGuide,
        isPortalEvent,
        isPortalKonstructor,
        isStatisticsTranscription,
        isStatisticsAi,
        isStatisticsTranscriptionSpend,
        isPortalStatisticsTranscription,
        isPortalStatisticsAi,
        isPortalStatisticsTranscriptionSpend,
        isHooks,
        isPortalHooks,
        isPortalDataImport,
        isSupport,
        isLogs,
        isDatabase,
        isSettings,
        isRenewalOffer,
        isSite,
    };
};
