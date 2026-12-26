import type { ReactNode } from 'react';
import { cn } from '@workspace/ui/lib/utils';

interface SidebarGroupProps {
    /** null — группа без заголовка. */
    title: string | null;
    /** Группа страниц внутри пункта: заголовок мельче, отступ меньше. */
    nested?: boolean;
    children: ReactNode;
}

/** Пункты меню под мелким заголовком. */
export const SidebarGroup = ({
    title,
    nested = false,
    children,
}: SidebarGroupProps) => (
    <div>
        {title && (
            <p
                className={cn(
                    'pb-1 font-medium text-muted-foreground',
                    nested ? 'px-2 text-[0.6875rem] leading-4' : 'px-3 text-xs',
                )}
            >
                {title}
            </p>
        )}
        <ul className="space-y-0.5">{children}</ul>
    </div>
);
