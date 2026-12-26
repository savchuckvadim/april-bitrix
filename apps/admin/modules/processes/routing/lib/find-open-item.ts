import type { NavItem } from '../model/navigation.types';
import { resolveActiveHref } from './resolve-active-href';

const addressesOf = ({ href, root, pages = [] }: NavItem): string[] => [
    href,
    ...(root ? [root] : []),
    ...pages.map(page => page.href),
];

/**
 * Пункт, которому принадлежит адрес: у него самое точное совпадение среди
 * ссылок всех пунктов и их страниц. null — адрес не относится ни к одному.
 */
export const findOpenItem = (
    items: readonly NavItem[],
    pathname: string | null,
): NavItem | null => {
    const address = resolveActiveHref(items.flatMap(addressesOf), pathname);
    if (address === null) return null;
    return items.find(item => addressesOf(item).includes(address)) ?? null;
};
