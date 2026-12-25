'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ChevronDown } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu';
import { GUIDES_MENU_LINKS, GUIDES_MENU_TITLE } from './consts/guides.const';
import { samePageHash } from './lib/same-page-hash';

/** Кнопка «Путеводители» в шапке: инструкции под рукой на любой странице. */
export const GuidesMenu = () => {
    const pathname = usePathname();

    // Путеводитель уже открыт — меняем якорь сами, чтобы страница
    // переключила раздел (почему — в samePageHash).
    const openSection = (href: string) => {
        const hash = samePageHash(href, pathname);
        if (hash) window.location.hash = hash;
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                    <BookOpen className="size-3" />
                    {GUIDES_MENU_TITLE}
                    <ChevronDown className="size-3" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {GUIDES_MENU_LINKS.map(link => (
                    <DropdownMenuItem
                        key={link.href}
                        asChild
                        onSelect={() => openSection(link.href)}
                    >
                        <Link href={link.href} className="cursor-pointer">
                            {link.title}
                        </Link>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
