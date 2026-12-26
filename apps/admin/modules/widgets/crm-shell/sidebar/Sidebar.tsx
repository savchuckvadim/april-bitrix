'use client';

import { useSideNav } from '@/modules/processes';
import { SidebarBrand } from './components/SidebarBrand';
import { SidebarGroup } from './components/SidebarGroup';
import { SidebarItem } from './components/SidebarItem';
import { SidebarPortal } from './components/SidebarPortal';
import { SIDEBAR_TEXT } from './consts/sidebar.const';
import { useActiveInView } from './hooks/use-active-in-view';
import { groupSidebarItems } from './lib/sidebar-groups.util';

/**
 * Боковое меню: подразделы открытого раздела или карточка портала.
 *
 * Прокручивается только список пунктов — название админки и домен портала
 * остаются на месте.
 */
export const Sidebar = () => {
    const { portalId, items } = useSideNav();
    const menuRef = useActiveInView();

    return (
        <aside className="flex h-full w-56 shrink-0 flex-col">
            <SidebarBrand />
            {portalId && <SidebarPortal portalId={portalId} />}
            <nav
                ref={menuRef}
                aria-label={
                    portalId
                        ? SIDEBAR_TEXT.portalLabel
                        : SIDEBAR_TEXT.sectionLabel
                }
                className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-2 [scrollbar-width:thin]"
            >
                {groupSidebarItems(items).map(group => (
                    <SidebarGroup
                        key={group.items[0]?.href}
                        title={group.title}
                    >
                        {group.items.map(item => (
                            <SidebarItem key={item.href} item={item} />
                        ))}
                    </SidebarGroup>
                ))}
            </nav>
        </aside>
    );
};
