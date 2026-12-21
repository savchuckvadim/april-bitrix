'use client';

import type { ReactNode } from 'react';
import { useShellChrome } from '@/modules/app/lib/hooks/use-shell-chrome';
import { useSmallDisplay } from '@/modules/app/lib/hooks/use-small-display';
import { ClientTypePromptDialog } from '@/modules/features/client-type-prompt';
import { ShellFrame } from '@/modules/shared';
import { AppHeader } from './AppHeader';
import { FocusHeader } from './FocusHeader';

/**
 * Каркас экранов во фрейме: шапка с клиентом и сделкой над содержимым. Окно
 * «Укажите тип клиента» стоит здесь же и открывается поверх любого экрана.
 * Какую шапку показать (полную, тонкую, только полосу перехода), решает
 * resolveShellChrome по адресу и ширине.
 */
export const AppShell = ({ children }: { children: ReactNode }) => {
    const { isSmall } = useSmallDisplay();
    const chrome = useShellChrome();
    return (
        <>
            <ShellFrame
                header={
                    chrome.header === 'hidden' ? (
                        <FocusHeader />
                    ) : (
                        <AppHeader slim={chrome.header === 'slim'} />
                    )
                }
                framed={isSmall}
            >
                {children}
            </ShellFrame>
            <ClientTypePromptDialog />
        </>
    );
};
