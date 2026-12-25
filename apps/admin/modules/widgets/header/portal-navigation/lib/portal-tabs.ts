import type { DeepRoute } from '@/modules/processes';

/** Вкладка карточки портала. */
export interface PortalTab {
    key: string;
    label: string;
    href: string;
    active: boolean;
}

/**
 * Вкладки карточки портала по порядку: сначала подключение клиента, дальше
 * настройки приложений, в конце — справочники и служебное.
 */
export const buildPortalTabs = (
    route: DeepRoute,
    portalId: string,
): PortalTab[] => {
    const base = `/portal/${portalId}`;
    const section = (
        key: string,
        label: string,
        active: boolean,
    ): PortalTab => ({ key, label, href: `${base}/${key}`, active });

    return [
        // Уводит из карточки портала, поэтому не бывает активной.
        {
            key: 'list',
            label: '← Все порталы',
            href: '/portal/list',
            active: false,
        },
        {
            key: 'overview',
            label: 'Обзор',
            href: base,
            // Статистика и события портала для разбора адреса — тоже
            // «карточка портала», но это не обзор.
            active:
                route.isPortalDetail &&
                !route.isPortalStatistics &&
                !route.isPortalEvent,
        },
        section('connection', 'Подключение', route.isPortalConnection),
        section('people', 'Сотрудники', route.isPortalPeople),
        section('features', 'Возможности', route.isPortalFeatures),
        section('cabinet', 'Кабинет', route.isPortalCabinet),
        section('keys', 'Ключи', route.isPortalKeys),
        section('app-settings', 'Настройки', route.isPortalAppSettings),
        section('pbx', 'Поля и сущности', route.isPortalPbx),
        section('ai-settings', 'AI', route.isPortalAiSettings),
        section('hooks', 'Хуки', route.isPortalHooks),
        section('data-import', 'Импорт данных', route.isPortalDataImport),
        section('questionnaires', 'Анкеты', route.isPortalQuestionnaires),
        section('badges', 'Бейджики', route.isPortalBadges),
        section('garant', 'Гарант', route.isPortalGarant),
        section('konstructor', 'Конструктор', route.isPortalKonstructor),
        section('provider', 'Поставщики', route.isPortalProvider),
        section('statistics', 'Статистика', route.isPortalStatistics),
        section(
            'vendor-super-users',
            'Сотрудники April',
            route.isPortalVendorSuperUsers,
        ),
    ];
};
