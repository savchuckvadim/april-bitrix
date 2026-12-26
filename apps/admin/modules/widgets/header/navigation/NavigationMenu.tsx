'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu';
import { cn } from '@workspace/ui/lib/utils';
import type { HeaderNavSection } from '@/modules/processes';
import { navigationItemClass } from './lib/navigation-item-class';

interface NavigationMenuProps {
    section: HeaderNavSection;
}

/** Раздел шапки с подразделами: они открываются по нажатию. */
export const NavigationMenu = ({
    section: { title, open, items },
}: NavigationMenuProps) => (
    // Не modal: соседний раздел открывается одним нажатием, а не вторым после
    // закрытия этого.
    <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
            <Button
                variant="ghost"
                size="sm"
                aria-current={open ? 'true' : undefined}
                className={navigationItemClass(open)}
            >
                {title}
                <ChevronDown className="size-3" />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-48">
            {items.map(item => (
                <DropdownMenuItem
                    key={item.href}
                    asChild
                    className={cn(
                        'cursor-pointer',
                        item.open && 'bg-primary/10 text-primary',
                    )}
                >
                    <Link
                        href={item.href}
                        aria-current={item.open ? 'page' : undefined}
                    >
                        {item.title}
                    </Link>
                </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
    </DropdownMenu>
);
