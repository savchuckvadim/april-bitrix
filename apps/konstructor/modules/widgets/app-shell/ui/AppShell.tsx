'use client';

import type { ReactNode } from 'react';
import { useShellChrome } from '@/modules/app/lib/hooks/use-shell-chrome';
import { useSmallDisplay } from '@/modules/app/lib/hooks/use-small-display';
// прямым путём: баррель сделки окно не экспортирует, его UI не едет в слушатели оболочки
import { SignerConfirmDialog } from '@/modules/entities/deal/ui/SignerConfirmDialog';
import { ClientTypePromptDialog } from '@/modules/features/client-type-prompt';
import { ShellFrame } from '@/modules/shared';
import { AppHeader } from './AppHeader';
import { FocusHeader } from './FocusHeader';

/**
 * Каркас экранов во фрейме: шапка с клиентом и сделкой над содержимым. Окна
 * «Укажите тип клиента» и «Подпись документа» стоят здесь же и открываются
 * поверх любого экрана.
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
            <SignerConfirmDialog />
        </>
    );
};
