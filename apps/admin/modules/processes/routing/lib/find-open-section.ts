import { NAV_SECTIONS } from '../consts/nav-sections.const';
import type { NavItem, NavSection } from '../model/navigation.types';
import { findOpenItem } from './find-open-item';

/** Открытый раздел шапки и его подраздел. */
export interface OpenSection {
    section: NavSection;
    item: NavItem;
}

/** Раздел и подраздел, которым принадлежит адрес; null — адрес не из меню. */
export const findOpenSection = (
    pathname: string | null,
): OpenSection | null => {
    const item = findOpenItem(
        NAV_SECTIONS.flatMap(section => section.items),
        pathname,
    );
    if (!item) return null;
    const section = NAV_SECTIONS.find(({ items }) => items.includes(item));
    return section ? { section, item } : null;
};
