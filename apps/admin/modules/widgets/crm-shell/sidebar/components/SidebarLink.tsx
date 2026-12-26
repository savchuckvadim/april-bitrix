import type { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@workspace/ui/lib/utils';

interface SidebarLinkProps {
    href: string;
    /** Открыта именно эта страница. */
    active: boolean;
    className?: string;
    children: ReactNode;
}

/** Строка бокового меню; длинное название переносится. */
export const SidebarLink = ({
    href,
    active,
    className,
    children,
}: SidebarLinkProps) => (
    <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
            'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
            active
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-foreground/80 hover:bg-accent hover:text-accent-foreground',
            className,
        )}
    >
        {children}
    </Link>
);
