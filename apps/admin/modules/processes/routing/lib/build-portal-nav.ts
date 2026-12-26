import { PORTAL_NAV } from '../consts/portal-nav.const';
import type { NavItem } from '../model/navigation.types';

/** Меню карточки портала с полными адресами. */
export const buildPortalNav = (portalId: string): NavItem[] => {
    const base = `/portal/${portalId}`;

    return PORTAL_NAV.map(item => ({
        ...item,
        href: `${base}${item.href}`,
        pages: item.pages?.map(page => ({
            ...page,
            href: `${base}${page.href}`,
        })),
    }));
};
