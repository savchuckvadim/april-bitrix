'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { ThemeTogglePanel } from '@workspace/theme';
import { Button } from '@workspace/ui/components/button';
import { useAuth } from '@/modules/features/auth';
import { GuidesMenu } from './navigation/GuidesMenu';
import { Navigation } from './navigation/Navigation';

/** Шапка: слева разделы админки, справа — общее для всех страниц. */
export const Header = () => {
    const router = useRouter();
    const { user, logout } = useAuth();

    return (
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 px-2">
            <Navigation />

            <div className="flex shrink-0 items-center justify-end gap-2">
                <GuidesMenu />
                {user && (
                    // Длинный логин обрезан: иначе он забирает место у разделов
                    <p
                        title={user.login}
                        className="max-w-24 truncate text-sm text-muted-foreground 2xl:max-w-48"
                    >
                        {user.login}
                    </p>
                )}
                <ThemeTogglePanel />
                <Button
                    variant="outline"
                    className="m-1 h-8"
                    onClick={() => {
                        logout();
                        router.replace('/auth/login');
                    }}
                >
                    <p className="text-sm">Выйти</p>
                    <LogOut className="size-3" />
                </Button>
            </div>
        </header>
    );
};
