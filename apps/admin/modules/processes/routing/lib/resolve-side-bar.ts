import {
    ALL_ENTITIES,
    aiAnalyticsEntities,
    aiKnowledgeEntities,
    clientEntities,
    garantEntities,
    hooksEntities,
    konstructorEntities,
    marketplaceEntities,
    portalAiSettingsEntities,
    portalAppSettingsEntities,
    portalEntities,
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
 * Чистая функция, а не тело хука: у раздела портала без своей ветки меню
 * молча уезжает в дефолт («Гарант» с baseUrl `/garant`) — ошибка не
 * падает, а выглядит как «сайдбар показывает чужие пункты». Проверяется
 * тестом рядом.
 */
export const resolveSideBar = (route: DeepRoute): SideBarView => {
    const {
        isGarant,
        isPortal,
        isClient,
        isMarketplace,
        isPortalList,
        isPortalGarant,
        isPortalPbx,
        isPortalKeys,
        isPortalAiSettings,
        isPortalAppSettings,
        isPortalQuestionnaires,
        isPortalBadges,
        isPortalProvider,
        isPortalDetail,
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

    let currentNavItems: ALL_ENTITIES = garantEntities;
    let baseUrl = '/garant';

    if (isGarant) {
        currentNavItems = garantEntities;
    } else if (isPortal) {
        currentNavItems = portalEntities;
        baseUrl = '/portal';
        if (isPortalList) {
            currentNavItems = portalEntities;
            baseUrl = '/portal/list';
        } else if (isPortalGarant) {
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
        } else if (isPortalDetail) {
            currentNavItems = portalEntities;
            baseUrl = `/portal/${portalId}`;
        }
    } else if (isClient) {
        currentNavItems = clientEntities;
        baseUrl = '/client';
    } else if (isMarketplace) {
        // Маркетплейс: url элементов — полные пути (в разделе есть /client)
        currentNavItems = marketplaceEntities;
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
