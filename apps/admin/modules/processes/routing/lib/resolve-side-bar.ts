import {
    ALL_ENTITIES,
    aiAnalyticsEntities,
    aiKnowledgeEntities,
    clientsEntities,
    connectEntities,
    garantEntities,
    homeEntities,
    hooksEntities,
    konstructorEntities,
    portalAiSettingsEntities,
    portalAppSettingsEntities,
    portalGarantEntities,
    portalHooksEntities,
    portalDataImportEntities,
    portalKeysEntities,
    portalKonstructorEntities,
    portalPbxEntities,
    portalProviderEntities,
    portalQuestionnairesEntities,
    portalBadgesEntities,
    supportEntities,
    logsEntities,
    settingsEntities,
    renewalOfferEntities,
    siteEntities,
} from '../consts/routes.consts';
import type { DeepRoute } from './resolve-deep-route';

/** Что рисует боковое меню: список пунктов и префикс их ссылок. */
export interface SideBarView {
    currentNavItems: ALL_ENTITIES;
    baseUrl: string;
}

/**
 * Пункты бокового меню по флагам маршрута.
 *
 * Чистая функция, а не тело хука: раздел без своей ветки молча получает
 * умолчание — меню главной, раздел портала без своей ветки — «Клиенты и
 * порталы». Ошибка не падает, а выглядит как «сайдбар показывает чужие
 * пункты». Проверяется тестом рядом.
 */
export const resolveSideBar = (route: DeepRoute): SideBarView => {
    const {
        isGarant,
        isPortal,
        isClient,
        isConnect,
        isPortalGarant,
        isPortalPbx,
        isPortalKeys,
        isPortalAiSettings,
        isPortalAppSettings,
        isPortalQuestionnaires,
        isPortalBadges,
        isPortalProvider,
        portalId,
        isKonstructor,
        isPortalKonstructor,
        isAiKnowledge,
        isAiAnalytics,
        isHooks,
        isPortalHooks,
        isPortalDataImport,
        isSupport,
        isLogs,
        isSettings,
        isRenewalOffer,
        isSite,
    } = route;

    // Главная, статистика, события, база данных: url элементов — полные пути
    let currentNavItems: ALL_ENTITIES = homeEntities;
    let baseUrl = '';

    if (isGarant) {
        currentNavItems = garantEntities;
        baseUrl = '/garant';
    } else if (isPortal) {
        // Список порталов, обзор портала и его разделы без своего меню
        // (кабинет, подключение, статистика…): url элементов — полные пути
        currentNavItems = clientsEntities;
        if (isPortalGarant) {
            currentNavItems = portalGarantEntities;
            baseUrl = `/portal/${portalId}/garant`;
        } else if (isPortalPbx) {
            currentNavItems = portalPbxEntities;
            baseUrl = `/portal/${portalId}/pbx`;
        } else if (isPortalKeys) {
            currentNavItems = portalKeysEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalAiSettings) {
            currentNavItems = portalAiSettingsEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalAppSettings) {
            currentNavItems = portalAppSettingsEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalQuestionnaires) {
            currentNavItems = portalQuestionnairesEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalBadges) {
            currentNavItems = portalBadgesEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalProvider) {
            currentNavItems = portalProviderEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalKonstructor) {
            currentNavItems = portalKonstructorEntities;
            baseUrl = `/portal/${portalId}/konstructor`;
        } else if (isPortalHooks) {
            currentNavItems = portalHooksEntities;
            baseUrl = `/portal/${portalId}`;
        } else if (isPortalDataImport) {
            currentNavItems = portalDataImportEntities;
            baseUrl = `/portal/${portalId}`;
        }
    } else if (isClient) {
        // Клиенты: url элементов — полные пути
        currentNavItems = clientsEntities;
        baseUrl = '';
    } else if (isConnect) {
        // Подключение и страницы маркетплейса: url элементов — полные пути
        currentNavItems = connectEntities;
        baseUrl = '';
    } else if (isAiKnowledge) {
        // База знаний AI: url элементов — полные пути
        currentNavItems = aiKnowledgeEntities;
        baseUrl = '';
    } else if (isAiAnalytics) {
        // AI-аналитика ОП: url элементов — полные пути
        currentNavItems = aiAnalyticsEntities;
        baseUrl = '';
    } else if (isHooks) {
        // Хуки и автоматика: url элементов — полные пути
        currentNavItems = hooksEntities;
        baseUrl = '';
    } else if (isSupport) {
        // Поддержка клиентов: url элементов — полные пути
        currentNavItems = supportEntities;
        baseUrl = '';
    } else if (isLogs) {
        // Журналы: url элементов — полные пути
        currentNavItems = logsEntities;
        baseUrl = '';
    } else if (isRenewalOffer) {
        // КП на год: url элементов — полные пути
        currentNavItems = renewalOfferEntities;
        baseUrl = '';
    } else if (isSite) {
        // Сайт: url элементов — полные пути
        currentNavItems = siteEntities;
        baseUrl = '';
    } else if (isSettings) {
        // Настройки приложения: url элементов — полные пути
        currentNavItems = settingsEntities;
        baseUrl = '';
    } else if (isKonstructor || isPortalKonstructor) {
        currentNavItems = konstructorEntities;
        baseUrl = isKonstructor
            ? '/konstructor'
            : `/portal/${portalId}/konstructor`;
    }

    return { currentNavItems, baseUrl };
};
