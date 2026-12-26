import type { SideNavPage } from '@/modules/processes';
import { groupSidebarItems } from '../lib/sidebar-groups.util';
import { SidebarGroup } from './SidebarGroup';
import { SidebarLink } from './SidebarLink';

interface SidebarPagesProps {
    pages: readonly SideNavPage[];
}

/** Страницы открытого пункта: с отступом и тонкой линией слева. */
export const SidebarPages = ({ pages }: SidebarPagesProps) => (
    <div className="my-1 ml-4 space-y-2 border-l pl-2">
        {groupSidebarItems(pages).map(group => (
            <SidebarGroup key={group.items[0]?.href} title={group.title} nested>
                {group.items.map(page => (
                    <li key={page.href}>
                        <SidebarLink
                            href={page.href}
                            active={page.active}
                            className="px-2 text-[0.8125rem] leading-[1.125rem]"
                        >
                            {page.title}
                        </SidebarLink>
                    </li>
                ))}
            </SidebarGroup>
        ))}
    </div>
);
