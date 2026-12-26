/** Ссылка меню. */
export interface NavPage {
    title: string;
    /** Полный адрес; в описании меню портала — от `/portal/:id`. */
    href: string;
    /** Мелкий заголовок над идущими подряд ссылками с одним `group`. */
    group?: string;
}

/** Подраздел раздела или пункт меню портала. */
export interface NavItem extends NavPage {
    /**
     * Общее начало адресов подраздела, если его ссылка уже: «Порталы» ведут на
     * `/portal/list`, а карточки порталов лежат в `/portal/:id`.
     */
    root?: string;
    /** Страницы, видны, пока подраздел открыт. Без них пункт — просто ссылка. */
    pages?: readonly NavPage[];
}

/** Раздел шапки: из одного подраздела — ссылка, из нескольких — меню. */
export interface NavSection {
    title: string;
    items: readonly NavItem[];
    /** Пункты бокового меню, если это не сами подразделы. */
    side?: readonly NavItem[];
}

/** Подраздел в меню шапки. */
export interface HeaderNavItem {
    title: string;
    href: string;
    open: boolean;
}

/** Раздел шапки для показа. */
export interface HeaderNavSection {
    title: string;
    /** Адрес раздела из одной страницы; null — у раздела меню. */
    href: string | null;
    open: boolean;
    items: HeaderNavItem[];
}

/** Страница в боковом меню. */
export interface SideNavPage extends NavPage {
    /** Самая точная ссылка для открытого адреса — одна на всё меню. */
    active: boolean;
}

/** Пункт бокового меню для показа. */
export interface SideNavItem extends SideNavPage {
    /** Внутри есть страницы. */
    expandable: boolean;
    /** Открыт сам пункт или одна из его страниц. */
    open: boolean;
    /** Страницы пункта; пусто, пока он закрыт. */
    pages: SideNavPage[];
}

/** Боковое меню: подразделы раздела или меню портала. */
export interface SideNavView {
    /** Id портала, если открыта его карточка. */
    portalId: string | null;
    items: SideNavItem[];
}
