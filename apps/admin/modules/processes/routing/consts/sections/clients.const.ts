import type { NavItem, NavSection } from '../../model/navigation.types';

const LOCAL_APP_GROUP = 'Локальное приложение';
const MARKETPLACE_GROUP = 'Маркетплейс (не используется)';

/**
 * Клиента подключаем через локальное приложение April; страницы маркетплейса
 * живут здесь же под своими адресами `/marketplace/*`.
 */
export const CONNECT_ITEM: NavItem = {
    title: 'Подключение',
    href: '/connect',
    pages: [
        {
            group: LOCAL_APP_GROUP,
            title: 'Новое подключение',
            href: '/connect/new',
        },
        { group: LOCAL_APP_GROUP, title: 'Подключения', href: '/connect' },
        {
            group: LOCAL_APP_GROUP,
            title: 'Виджеты приложения',
            href: '/connect/widgets',
        },
        {
            group: LOCAL_APP_GROUP,
            title: 'Ключи приложений',
            href: '/marketplace/secrets',
        },
        {
            group: LOCAL_APP_GROUP,
            title: 'Установки',
            href: '/marketplace/installs',
        },
        {
            group: LOCAL_APP_GROUP,
            title: 'Журнал событий',
            href: '/marketplace/events',
        },
        {
            group: LOCAL_APP_GROUP,
            title: 'Инструкция',
            href: '/marketplace/cabinet-guide',
        },
        {
            group: MARKETPLACE_GROUP,
            title: 'Заявки',
            href: '/marketplace/applications',
        },
        {
            group: MARKETPLACE_GROUP,
            title: 'Коды подключения',
            href: '/marketplace/invites',
        },
    ],
};

export const CLIENTS_ITEM: NavItem = { title: 'Клиенты', href: '/client' };

export const PORTALS_ITEM: NavItem = {
    title: 'Порталы',
    href: '/portal/list',
    root: '/portal',
};

export const CLIENTS_SECTION: NavSection = {
    title: 'Клиенты',
    items: [
        CONNECT_ITEM,
        CLIENTS_ITEM,
        PORTALS_ITEM,
        { title: 'Поддержка', href: '/support' },
    ],
};
