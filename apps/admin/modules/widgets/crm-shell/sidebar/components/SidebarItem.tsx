import { ChevronRight } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import type { SideNavItem } from '@/modules/processes';
import { SidebarLink } from './SidebarLink';
import { SidebarPages } from './SidebarPages';

interface SidebarItemProps {
    item: SideNavItem;
}

/** Пункт меню; под открытым — его страницы. */
export const SidebarItem = ({ item }: SidebarItemProps) => (
    <li>
        <SidebarLink
            href={item.href}
            active={item.active}
            className={cn(
                item.open && !item.active && 'font-medium text-foreground',
            )}
        >
            <span className="min-w-0 flex-1">{item.title}</span>
            {item.expandable && (
                <ChevronRight
                    className={cn(
                        'size-3.5 shrink-0 text-muted-foreground transition-transform',
                        item.open && 'rotate-90',
                    )}
                />
            )}
        </SidebarLink>
        {item.pages.length > 0 && <SidebarPages pages={item.pages} />}
    </li>
);
