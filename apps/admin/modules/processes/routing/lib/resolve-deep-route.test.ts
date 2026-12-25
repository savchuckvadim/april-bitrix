import { describe, expect, it } from 'vitest';
import { resolveDeepRoute } from './resolve-deep-route';
import { resolveSideBar } from './resolve-side-bar';
import {
    aiAnalyticsEntities,
    aiKnowledgeEntities,
    clientsEntities,
    connectEntities,
    garantEntities,
    hooksEntities,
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
    renewalOfferEntities,
    siteEntities,
    logsEntities,
    settingsEntities,
} from '../consts/routes.consts';

const PORTAL_ID = '42';

/**
 * Разделы карточки портала со своим боковым меню. Новый раздел добавляется
 * сюда — и сразу проверяется на оба провала: «не выбился из карточки
 * портала» и «не получил своего меню».
 */
const PORTAL_SECTIONS = [
    { section: 'garant', entities: portalGarantEntities },
    { section: 'pbx', entities: portalPbxEntities },
    { section: 'keys', entities: portalKeysEntities },
    { section: 'ai-settings', entities: portalAiSettingsEntities },
    { section: 'app-settings', entities: portalAppSettingsEntities },
    { section: 'questionnaires', entities: portalQuestionnairesEntities },
    { section: 'badges', entities: portalBadgesEntities },
    { section: 'provider', entities: portalProviderEntities },
    { section: 'konstructor', entities: portalKonstructorEntities },
    { section: 'hooks', entities: portalHooksEntities },
    { section: 'data-import', entities: portalDataImportEntities },
] as const;

describe('resolveDeepRoute: раздел «Поддержка клиентов»', () => {
    it('/support — верхний уровень со своим меню, не портал и не хуки', () => {
        const route = resolveDeepRoute('/support', '');

        expect(route.isSupport).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(route.isHooks).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: supportEntities,
            baseUrl: '',
        });
    });
});

describe('resolveDeepRoute: путеводитель «Кабинет клиента»', () => {
    it('/marketplace/cabinet-guide — в разделе «Подключение», пункт есть в его меню', () => {
        const route = resolveDeepRoute('/marketplace/cabinet-guide', '');

        expect(route.isMarketplace).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: connectEntities,
            baseUrl: '',
        });
        expect(connectEntities.map(entity => entity.item.get.url)).toContain(
            '/marketplace/cabinet-guide',
        );
    });
});

describe('resolveDeepRoute: раздел «Подключение»', () => {
    it.each([
        '/connect',
        '/connect/new',
        '/connect/widgets',
        '/connect/что-угодно',
        '/marketplace/applications',
        '/marketplace/secrets',
    ])('%s — раздел «Подключение»', pathname => {
        expect(resolveDeepRoute(pathname, '').isConnect).toBe(true);
    });

    it('мастер портала — раздел «Подключение», а не карточка портала', () => {
        const route = resolveDeepRoute(
            `/connect/portal/${PORTAL_ID}`,
            PORTAL_ID,
        );

        expect(route.isConnect).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(route.isPortalDetail).toBe(false);
    });

    it('маркетплейс — только страницы под своим адресом', () => {
        expect(resolveDeepRoute('/connect', '').isMarketplace).toBe(false);
        expect(resolveDeepRoute('/marketplace/secrets', '').isMarketplace).toBe(
            true,
        );
    });

    it('клиенты и вкладка «Подключение» портала раздел не включают', () => {
        expect(resolveDeepRoute('/client', '').isConnect).toBe(false);
        expect(
            resolveDeepRoute(`/portal/${PORTAL_ID}/connection`, PORTAL_ID)
                .isConnect,
        ).toBe(false);
    });
});

describe('resolveDeepRoute: раздел «Журналы»', () => {
    it('/logs — верхний уровень со своим меню', () => {
        const route = resolveDeepRoute('/logs', '');

        expect(route.isLogs).toBe(true);
        expect(route.isSupport).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: logsEntities,
            baseUrl: '',
        });
    });
});

describe('resolveDeepRoute: раздел «Хуки и автоматика»', () => {
    it('/hooks — верхний уровень со своим меню, не портал', () => {
        const route = resolveDeepRoute('/hooks', '');

        expect(route.isHooks).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(route.isPortalHooks).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: hooksEntities,
            baseUrl: '',
        });
    });

    it('карточка хука остаётся в разделе', () => {
        const route = resolveDeepRoute('/hooks/lead-to-work', '');

        expect(route.isHooks).toBe(true);
        expect(resolveSideBar(route).currentNavItems).toBe(hooksEntities);
    });

    it('хуки портала — раздел карточки портала с меню «хуки + настройки»', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/hooks/lead-to-work`,
            PORTAL_ID,
        );

        expect(route.isPortalHooks).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isHooks).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: portalHooksEntities,
            baseUrl: `/portal/${PORTAL_ID}`,
        });
    });
});

describe('resolveDeepRoute: карточка портала и её разделы', () => {
    it('портал без раздела — это карточка портала', () => {
        const route = resolveDeepRoute(`/portal/${PORTAL_ID}`, PORTAL_ID);

        expect(route.isPortal).toBe(true);
        expect(route.isPortalDetail).toBe(true);
        expect(route.isPortalQuestionnaires).toBe(false);
    });

    it.each(PORTAL_SECTIONS)(
        'раздел «$section» не считается карточкой портала',
        ({ section }) => {
            const route = resolveDeepRoute(
                `/portal/${PORTAL_ID}/${section}`,
                PORTAL_ID,
            );

            expect(route.isPortal).toBe(true);
            expect(route.isPortalDetail).toBe(false);
        },
    );

    it('«Анкеты» поднимают свой флаг и гасят соседние разделы', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/questionnaires`,
            PORTAL_ID,
        );

        expect(route.isPortalQuestionnaires).toBe(true);
        expect(route.isPortalAppSettings).toBe(false);
        expect(route.isPortalAiSettings).toBe(false);
        expect(route.isPortalKeys).toBe(false);
        expect(route.isPortalPbx).toBe(false);
        expect(route.isPortalProvider).toBe(false);
    });

    it('«Суперюзеры» поднимают свой флаг и не считаются карточкой портала', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/vendor-super-users`,
            PORTAL_ID,
        );

        expect(route.isPortalVendorSuperUsers).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalQuestionnaires).toBe(false);
        expect(route.isPortalAppSettings).toBe(false);
    });

    it('«Кабинет» поднимает свой флаг и не считается карточкой портала', () => {
        const route = resolveDeepRoute(`/portal/${PORTAL_ID}/cabinet`, PORTAL_ID);

        expect(route.isPortalCabinet).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalVendorSuperUsers).toBe(false);
    });

    it('«Подключение» поднимает свой флаг и не считается карточкой портала', () => {
        const route = resolveDeepRoute(`/portal/${PORTAL_ID}/connection`, PORTAL_ID);

        expect(route.isPortalConnection).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalCabinet).toBe(false);
    });

    it('«Сотрудники» поднимают свой флаг и не считаются карточкой портала', () => {
        const route = resolveDeepRoute(`/portal/${PORTAL_ID}/people`, PORTAL_ID);

        expect(route.isPortalPeople).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalConnection).toBe(false);
        expect(route.isPortalCabinet).toBe(false);
        expect(resolveDeepRoute('/people', '').isPortalPeople).toBe(false);
    });

    it('«Возможности» поднимают свой флаг и не считаются карточкой портала', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/features`,
            PORTAL_ID,
        );

        expect(route.isPortalFeatures).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalPeople).toBe(false);
        expect(route.isPortalAppSettings).toBe(false);
        expect(resolveDeepRoute('/features', '').isPortalFeatures).toBe(false);
    });

    it('вложенные экраны раздела остаются в своём разделе', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/questionnaires/some-id`,
            PORTAL_ID,
        );

        expect(route.isPortalQuestionnaires).toBe(true);
        expect(route.isPortalDetail).toBe(false);
    });

    it('«Анкеты» вне портала разделом портала не считаются', () => {
        const route = resolveDeepRoute('/garant/questionnaires', '');

        expect(route.isPortal).toBe(false);
        expect(route.isPortalQuestionnaires).toBe(false);
        expect(route.isGarant).toBe(true);
    });

    it('список порталов остаётся списком', () => {
        const route = resolveDeepRoute('/portal/list', '');

        expect(route.isPortalList).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(route.isPortalQuestionnaires).toBe(false);
    });

    it('разделы вне портала новый раздел не задевает', () => {
        expect(resolveDeepRoute('/dashboard', '').isDashboard).toBe(true);
        expect(resolveDeepRoute('/client', '').isClient).toBe(true);
        expect(resolveDeepRoute('/marketplace/invites', '').isMarketplace).toBe(
            true,
        );
        expect(
            resolveDeepRoute('/statistics/transcription', '')
                .isStatisticsTranscription,
        ).toBe(true);
        expect(
            resolveDeepRoute(`/portal/${PORTAL_ID}/statistics/ai`, PORTAL_ID)
                .isPortalStatisticsAi,
        ).toBe(true);
    });
});

describe('resolveDeepRoute: раздел «AI-аналитика ОП»', () => {
    it('/ai-analytics/audit поднимает флаги раздела и экрана аудита', () => {
        const route = resolveDeepRoute('/ai-analytics/audit', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsAudit).toBe(true);
        expect(route.isAiKnowledge).toBe(false);
        expect(route.isPortal).toBe(false);
        expect(route.isPortalDetail).toBe(false);
    });

    it('корень раздела — без флагов экранов', () => {
        const route = resolveDeepRoute('/ai-analytics', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(route.isAiAnalyticsModel).toBe(false);
    });

    it('/ai-analytics/model поднимает флаг экрана модели, не аудита', () => {
        const route = resolveDeepRoute('/ai-analytics/model', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsModel).toBe(true);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(route.isPortalDetail).toBe(false);
    });

    it('в меню раздела «Обновить всё» первым, «Модель и обратная связь» — рядом с аудитом', () => {
        const view = resolveSideBar(resolveDeepRoute('/ai-analytics/model', ''));

        expect(view.currentNavItems).toBe(aiAnalyticsEntities);
        expect(
            view.currentNavItems.map(
                entity => `${view.baseUrl}${entity.item.get.url}`,
            ),
        ).toEqual([
            '/ai-analytics/refresh',
            '/ai-analytics/audit',
            '/ai-analytics/model',
            '/ai-analytics/call-reviews',
            '/ai-analytics/guide',
            '/ai-analytics/prompt',
            '/ai-analytics/methodologies',
        ]);
    });

    it('/ai-analytics/prompt («Запрос к модели») остаётся в разделе без флагов других экранов', () => {
        const route = resolveDeepRoute('/ai-analytics/prompt', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsGuide).toBe(false);
        expect(route.isAiAnalyticsModel).toBe(false);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(resolveSideBar(route).currentNavItems).toBe(aiAnalyticsEntities);
    });

    it('/ai-analytics/call-reviews («Отзывы о разборах») остаётся в разделе без флагов других экранов', () => {
        const route = resolveDeepRoute('/ai-analytics/call-reviews', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsGuide).toBe(false);
        expect(route.isAiAnalyticsModel).toBe(false);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(resolveSideBar(route).currentNavItems).toBe(aiAnalyticsEntities);
    });

    it('/ai-analytics/methodologies («Методики продаж») остаётся в разделе без флагов других экранов', () => {
        const route = resolveDeepRoute('/ai-analytics/methodologies', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsGuide).toBe(false);
        expect(route.isAiAnalyticsModel).toBe(false);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(resolveSideBar(route).currentNavItems).toBe(aiAnalyticsEntities);
    });

    it('/ai-analytics/refresh («Обновить всё») остаётся в разделе без флагов других экранов', () => {
        const route = resolveDeepRoute('/ai-analytics/refresh', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsGuide).toBe(false);
        expect(route.isAiAnalyticsModel).toBe(false);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(resolveSideBar(route).currentNavItems).toBe(aiAnalyticsEntities);
    });

    it('/ai-analytics/guide поднимает флаг путеводителя и остаётся в разделе', () => {
        const route = resolveDeepRoute('/ai-analytics/guide', '');

        expect(route.isAiAnalytics).toBe(true);
        expect(route.isAiAnalyticsGuide).toBe(true);
        expect(route.isAiAnalyticsModel).toBe(false);
        expect(route.isAiAnalyticsAudit).toBe(false);
        expect(resolveSideBar(route).currentNavItems).toBe(aiAnalyticsEntities);
    });

    it('«База знаний AI» и «AI-аналитика» не путаются между собой', () => {
        const route = resolveDeepRoute('/ai-knowledge', '');

        expect(route.isAiKnowledge).toBe(true);
        expect(route.isAiAnalytics).toBe(false);
    });

    it('раздел получает своё меню с полными ссылками', () => {
        const view = resolveSideBar(resolveDeepRoute('/ai-analytics/audit', ''));

        expect(view.currentNavItems).toBe(aiAnalyticsEntities);
        expect(view.currentNavItems).not.toBe(aiKnowledgeEntities);
        expect(view.baseUrl).toBe('');
        expect(
            `${view.baseUrl}${view.currentNavItems[0]?.item.get.url}`,
        ).toBe('/ai-analytics/refresh');
    });
});

describe('resolveSideBar: боковое меню разделов портала', () => {
    it.each(PORTAL_SECTIONS)(
        'раздел «$section» получает своё меню, а не общее «Клиенты и порталы»',
        ({ section, entities }) => {
            const view = resolveSideBar(
                resolveDeepRoute(`/portal/${PORTAL_ID}/${section}`, PORTAL_ID),
            );

            expect(view.currentNavItems).toBe(entities);
            expect(view.currentNavItems).not.toBe(clientsEntities);
            expect(view.currentNavItems).not.toBe(garantEntities);
        },
    );

    it('ссылки «Анкет» строятся от карточки портала', () => {
        const view = resolveSideBar(
            resolveDeepRoute(`/portal/${PORTAL_ID}/questionnaires`, PORTAL_ID),
        );

        expect(view.baseUrl).toBe(`/portal/${PORTAL_ID}`);
        expect(
            `${view.baseUrl}${view.currentNavItems[0]?.item.get.url}`,
        ).toBe(`/portal/${PORTAL_ID}/questionnaires`);
    });

    it('«Печати, подписи и логотипы» остаются в разделе поставщиков и имеют свой пункт меню', () => {
        const route = resolveDeepRoute(
            `/portal/${PORTAL_ID}/provider/images`,
            PORTAL_ID,
        );
        const view = resolveSideBar(route);
        const links = view.currentNavItems.map(
            (entity) => `${view.baseUrl}${entity.item.get.url}`,
        );

        expect(route.isPortalProvider).toBe(true);
        expect(route.isPortalDetail).toBe(false);
        expect(view.currentNavItems).toBe(portalProviderEntities);
        expect(links).toEqual([
            `/portal/${PORTAL_ID}/provider`,
            `/portal/${PORTAL_ID}/provider/images`,
        ]);
    });

    it('карточка портала показывает меню «Клиенты и порталы» с полными путями', () => {
        const view = resolveSideBar(
            resolveDeepRoute(`/portal/${PORTAL_ID}`, PORTAL_ID),
        );

        expect(view.currentNavItems).toBe(clientsEntities);
        expect(view.baseUrl).toBe('');
    });
});

describe('resolveDeepRoute: раздел «Сайт»', () => {
    it('/site/media — верхний уровень со своим меню', () => {
        const route = resolveDeepRoute('/site/media', '');

        expect(route.isSite).toBe(true);
        expect(route.isSettings).toBe(false);
        expect(route.isRenewalOffer).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: siteEntities,
            baseUrl: '',
        });
    });

    it('чужие разделы раздел «Сайт» не включают', () => {
        expect(resolveDeepRoute('/settings', '').isSite).toBe(false);
        expect(resolveDeepRoute('/portal/42/site', '42').isSite).toBe(false);
    });
});

describe('resolveDeepRoute: раздел «КП на год»', () => {
    it('/renewal-offer — верхний уровень со своим меню', () => {
        const route = resolveDeepRoute('/renewal-offer', '');

        expect(route.isRenewalOffer).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(route.isSettings).toBe(false);
        expect(resolveSideBar(route)).toEqual({
            currentNavItems: renewalOfferEntities,
            baseUrl: '',
        });
    });
});

describe('resolveDeepRoute: вкладка «Расход на распознавание»', () => {
    it('общая и портальная вкладки расхода, соседние вкладки не путаются', () => {
        const common = resolveDeepRoute('/statistics/transcription-spend', '');
        expect(common.isStatisticsTranscriptionSpend).toBe(true);
        expect(common.isStatisticsTranscription).toBe(false);

        const portal = resolveDeepRoute(
            `/portal/${PORTAL_ID}/statistics/transcription-spend`,
            PORTAL_ID,
        );
        expect(portal.isPortalStatisticsTranscriptionSpend).toBe(true);
        expect(portal.isPortalStatisticsTranscription).toBe(false);
        expect(portal.isPortalStatistics).toBe(true);
    });
});

describe('resolveDeepRoute: раздел «Настройки»', () => {
    it('/settings/kpi-sheets — внутри «Настроек», пункт меню «Google-таблицы KPI»', () => {
        const route = resolveDeepRoute('/settings/kpi-sheets', '');
        const view = resolveSideBar(route);

        expect(route.isSettings).toBe(true);
        expect(route.isPortal).toBe(false);
        expect(view).toEqual({ currentNavItems: settingsEntities, baseUrl: '' });
        expect(
            view.currentNavItems.map(entity => entity.item.get.url),
        ).toEqual(['/settings', '/settings/kpi-sheets']);
    });
});

describe('resolveDeepRoute: раздел «База данных»', () => {
    it('/database — свой раздел, не журналы и не настройки', () => {
        const route = resolveDeepRoute('/database', '');

        expect(route.isDatabase).toBe(true);
        expect(route.isLogs).toBe(false);
        expect(route.isSettings).toBe(false);
    });

    it('другие разделы раздел «База данных» не включают', () => {
        expect(resolveDeepRoute('/logs', '').isDatabase).toBe(false);
    });
});
