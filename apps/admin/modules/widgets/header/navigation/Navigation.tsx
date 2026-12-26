'use client';

import { useHeaderNav } from '@/modules/processes';
import { NavigationLink } from './NavigationLink';
import { NavigationMenu } from './NavigationMenu';
import { NAVIGATION_LABEL } from './consts/navigation.const';

/** Разделы админки в шапке; открытый выделен. */
export const Navigation = () => {
    const sections = useHeaderNav();

    return (
        // Помещается с 1280 px; на меньшей ширине строка прокручивается сама, а
        // не выталкивает правый блок шапки.
        <nav
            aria-label={NAVIGATION_LABEL}
            className="flex h-full min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden px-1"
        >
            {sections.map(section =>
                section.href ? (
                    <NavigationLink
                        key={section.title}
                        title={section.title}
                        href={section.href}
                        open={section.open}
                    />
                ) : (
                    <NavigationMenu key={section.title} section={section} />
                ),
            )}
        </nav>
    );
};
