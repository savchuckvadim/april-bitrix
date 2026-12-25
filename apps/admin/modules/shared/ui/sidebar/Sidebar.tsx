'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@workspace/ui/lib/utils';
import {
    Users,
    Settings,
    Home,
    ChevronRight,
    Activity,
    Plus,
} from 'lucide-react';

import { useCurrentSideBar } from '@/modules/processes';
import { resolveActiveSidebarHref } from './lib/sidebar-active.util';
import { groupSidebarItems } from './lib/sidebar-groups.util';

const getIconByEntityName = (entityName: string) => {
    switch (entityName) {
        case 'client':
            return Users;
        case 'bitrix-app':
            return Settings;
        case 'connect-new':
            return Plus;
        default:
            return Activity;
    }
}


export function Sidebar() {
    const pathname = usePathname();
    const {currentNavItems, baseUrl} = useCurrentSideBar();
    // Горит один пункт: самый конкретный из подходящих по адресу.
    const activeHref = resolveActiveSidebarHref(
        currentNavItems.map((item) => `${baseUrl}${item.item.get.url}`),
        pathname,
    );
    return (
        <div className="flex h-screen w-[200px] flex-col ">
            <div className="flex h-16 items-center  px-6">
                <Link href="/dashboard" className="flex items-center gap-2">
                    <Home className="h-6 w-6 text-primary" />
                    <span className="text-lg font-bold">Admin Panel</span>
                </Link>
            </div>
            <nav className="flex-1 space-y-4 p-4">
                {groupSidebarItems(currentNavItems).map((group, index) => (
                    <div key={`${index}-${group.title ?? ''}`} className="space-y-1">
                        {group.title && (
                            <p className="px-3 text-xs font-medium text-muted-foreground">
                                {group.title}
                            </p>
                        )}
                        {group.items.map((item) => {
                            const Icon = getIconByEntityName(item.item.name);
                            const href = `${baseUrl}${item.item.get.url}`;
                            const isActive = href === activeHref;
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                        isActive
                                            ? 'bg-primary/20 text-primary'
                                            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                                    )}
                                >
                                    <Icon className="h-5 w-5" />
                                    <span>{item.item.title}</span>
                                    {isActive && (
                                        <ChevronRight className="ml-auto h-4 w-4" />
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </nav>
        </div>
    );
}

