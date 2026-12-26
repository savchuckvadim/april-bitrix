'use client';

import Link from 'next/link';
import { Button } from '@workspace/ui/components/button';
import { navigationItemClass } from './lib/navigation-item-class';

interface NavigationLinkProps {
    title: string;
    href: string;
    open: boolean;
}

/** Раздел шапки из одной страницы. */
export const NavigationLink = ({ title, href, open }: NavigationLinkProps) => (
    <Button
        asChild
        variant="ghost"
        size="sm"
        className={navigationItemClass(open)}
    >
        <Link href={href} aria-current={open ? 'page' : undefined}>
            {title}
        </Link>
    </Button>
);
