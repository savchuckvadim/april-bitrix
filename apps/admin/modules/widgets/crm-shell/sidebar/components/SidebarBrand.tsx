import Link from 'next/link';
import { Home } from 'lucide-react';
import { HOME_ITEM } from '@/modules/processes';
import { SIDEBAR_TEXT } from '../consts/sidebar.const';

/** Название админки — ссылка на главную. */
export const SidebarBrand = () => (
    <div className="flex h-14 shrink-0 items-center px-6">
        <Link
            href={HOME_ITEM.href}
            className="flex items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <Home className="size-5 shrink-0 text-primary" />
            {SIDEBAR_TEXT.brand}
        </Link>
    </div>
);
