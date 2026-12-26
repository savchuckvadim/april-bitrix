import { NAV_SECTIONS } from '../consts/nav-sections.const';
import type { HeaderNavSection } from '../model/navigation.types';
import { findOpenSection } from './find-open-section';

/** Разделы шапки; открыт один — тот, чей подраздел владеет адресом. */
export const buildHeaderNav = (pathname: string | null): HeaderNavSection[] => {
    const open = findOpenSection(pathname);

    return NAV_SECTIONS.map(section => {
        const [first, ...rest] = section.items;
        return {
            title: section.title,
            href: first && rest.length === 0 ? first.href : null,
            open: section === open?.section,
            items: section.items.map(item => ({
                title: item.title,
                href: item.href,
                open: item === open?.item,
            })),
        };
    });
};
