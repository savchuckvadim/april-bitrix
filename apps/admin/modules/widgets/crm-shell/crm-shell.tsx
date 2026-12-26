'use client';

import { usePathname } from 'next/navigation';
import { Header } from '../header/Header';
import { Sidebar } from './sidebar/Sidebar';

interface CrmShellProps {
    children: React.ReactNode;
}

export function CrmShell({ children }: CrmShellProps) {
    const pathname = usePathname();

    // Страницы аутентификации — без шапки/сайдбара (голая форма)
    if (pathname.startsWith('/auth')) {
        return <>{children}</>;
    }

    return (
        // Высота — по окну, а не `h-full`: у обёрток выше своей высоты нет, и
        // вместе с длинной страницей уезжали бы шапка и меню.
        <div className="flex h-dvh w-full overflow-hidden">
            <Sidebar />
            <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <Header />
                <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
            </div>
        </div>
    );
}
