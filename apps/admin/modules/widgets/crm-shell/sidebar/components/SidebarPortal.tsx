'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { usePortal } from '@/modules/entities/portal';
import { PORTALS_ITEM } from '@/modules/processes';
import { SIDEBAR_TEXT } from '../consts/sidebar.const';

interface SidebarPortalProps {
    portalId: string;
}

/** Над меню портала: возврат к списку и домен открытого портала. */
export const SidebarPortal = ({ portalId }: SidebarPortalProps) => {
    const { data: portal } = usePortal(Number(portalId));

    return (
        <div className="shrink-0 space-y-1.5 border-b px-6 pb-3">
            <Link
                href={PORTALS_ITEM.href}
                className="inline-flex items-center gap-1.5 rounded-md text-[0.8125rem] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
                <ArrowLeft className="size-3.5 shrink-0" />
                {SIDEBAR_TEXT.allPortals}
            </Link>
            {/* Строка занята и до ответа: меню под ней не прыгает */}
            <p className="min-h-5 text-sm font-medium break-words">
                {portal?.domain}
            </p>
        </div>
    );
};
