import { HOME_SECTION } from '../consts/sections/home.const';
import type {
    NavItem,
    SideNavItem,
    SideNavView,
} from '../model/navigation.types';
import { buildPortalNav } from './build-portal-nav';
import { findOpenItem } from './find-open-item';
import { findOpenSection } from './find-open-section';
import { resolveActiveHref } from './resolve-active-href';
import { resolvePortalId } from './resolve-portal-id';

/** Подразделы открытого раздела; адрес не из меню — как на главной. */
const sectionItems = (pathname: string | null): readonly NavItem[] => {
    const section = findOpenSection(pathname)?.section ?? HOME_SECTION;
    return section.side ?? section.items;
};

const toSideItem = (
    item: NavItem,
    open: boolean,
    pathname: string | null,
): SideNavItem => {
    const pages = item.pages ?? [];
    const activePage = open
        ? resolveActiveHref(
              pages.map(page => page.href),
              pathname,
          )
        : null;

    return {
        title: item.title,
        href: item.href,
        group: item.group,
        expandable: pages.length > 0,
        open,
        // Страница точнее пункта: на `/connect` горят «Подключения», а
        // «Подключение» над ними только раскрыто.
        active: open && activePage === null,
        pages: open
            ? pages.map(page => ({
                  ...page,
                  active: page.href === activePage,
              }))
            : [],
    };
};

/** Боковое меню для адреса: портала, если открыта его карточка, иначе раздела. */
export const buildSideNav = (pathname: string | null): SideNavView => {
    const portalId = resolvePortalId(pathname);
    const items: readonly NavItem[] = portalId
        ? buildPortalNav(portalId)
        : sectionItems(pathname);
    const openItem = findOpenItem(items, pathname);

    return {
        portalId,
        items: items.map(item => toSideItem(item, item === openItem, pathname)),
    };
};
