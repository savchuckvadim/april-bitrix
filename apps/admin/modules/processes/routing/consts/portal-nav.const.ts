import type { NavItem } from '../model/navigation.types';
import { PORTAL_KONSTRUCTOR_PAGES } from './portal/konstructor-pages.const';
import { PORTAL_PBX_PAGES } from './portal/pbx-pages.const';
import { STATISTICS_PAGES } from './statistics-pages.const';

const CLIENT_GROUP = 'Клиент';
const SETUP_GROUP = 'Настройка';
const CATALOG_GROUP = 'КП и договоры';
const SERVICE_GROUP = 'Служебное';

/**
 * Меню карточки портала: группы → пункты → страницы. Адреса — от
 * `/portal/:id`, полными их делает `buildPortalNav`.
 */
export const PORTAL_NAV: readonly NavItem[] = [
    { group: CLIENT_GROUP, title: 'Обзор', href: '' },
    { group: CLIENT_GROUP, title: 'Подключение', href: '/connection' },
    { group: CLIENT_GROUP, title: 'Сотрудники', href: '/people' },
    { group: CLIENT_GROUP, title: 'Кабинет', href: '/cabinet' },
    { group: CLIENT_GROUP, title: 'Возможности', href: '/features' },

    { group: SETUP_GROUP, title: 'Ключи', href: '/keys' },
    {
        group: SETUP_GROUP,
        title: 'Настройки приложений',
        href: '/app-settings',
    },
    {
        group: SETUP_GROUP,
        title: 'Поля и сущности',
        href: '/pbx',
        pages: PORTAL_PBX_PAGES,
    },
    { group: SETUP_GROUP, title: 'AI', href: '/ai-settings' },
    { group: SETUP_GROUP, title: 'Хуки', href: '/hooks' },
    { group: SETUP_GROUP, title: 'Анкеты', href: '/questionnaires' },
    { group: SETUP_GROUP, title: 'Бейджики', href: '/badges' },
    { group: SETUP_GROUP, title: 'Импорт данных', href: '/data-import' },

    {
        group: CATALOG_GROUP,
        title: 'Гарант',
        href: '/garant',
        pages: [
            { title: 'Единицы измерения', href: '/garant/measures' },
            { title: 'Договоры', href: '/garant/contracts' },
            { title: 'Регионы', href: '/garant/regions' },
        ],
    },
    {
        group: CATALOG_GROUP,
        title: 'Конструктор',
        href: '/konstructor',
        pages: PORTAL_KONSTRUCTOR_PAGES,
    },
    {
        group: CATALOG_GROUP,
        title: 'Поставщики',
        href: '/provider',
        pages: [
            { title: 'Список поставщиков', href: '/provider' },
            { title: 'Печати, подписи и логотипы', href: '/provider/images' },
        ],
    },

    {
        group: SERVICE_GROUP,
        title: 'Статистика',
        href: '/statistics',
        pages: STATISTICS_PAGES,
    },
    {
        group: SERVICE_GROUP,
        title: 'Сотрудники April',
        href: '/vendor-super-users',
    },
];
