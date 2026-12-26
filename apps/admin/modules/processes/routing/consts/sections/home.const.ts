import type { NavItem, NavSection } from '../../model/navigation.types';
import { CLIENTS_ITEM, CONNECT_ITEM, PORTALS_ITEM } from './clients.const';

export const HOME_ITEM: NavItem = { title: 'Главная', href: '/dashboard' };

/** Сбоку на главной — то, с чего начинают работу с клиентом. */
export const HOME_SECTION: NavSection = {
    title: HOME_ITEM.title,
    items: [HOME_ITEM],
    side: [HOME_ITEM, CONNECT_ITEM, CLIENTS_ITEM, PORTALS_ITEM],
};
