'use client';

import { House, Landmark, RefreshCcw, Settings, UsersRound } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { ThemeTogglePanel } from '@workspace/theme';
import { cn } from '@workspace/ui/lib/utils';
import { useAppShell } from '../hooks/use-app-shell';

export interface ShellActionsProps {
    /** Мельче кнопки (24 вместо 32 px) */
    slim?: boolean;
}

/**
 * Правый край шапки: «домой», служебные разделы, обновление, оформление.
 * Один угол на всё приложение — как в «Звонках». `slim` — мельче кнопки (24 вместо 32 px).
 */
export const ShellActions = ({ slim = false }: ShellActionsProps) => {
    const shell = useAppShell();
    const size = slim ? 'sm' : 'md';

    return (
        <div className={cn('ml-auto flex shrink-0 items-center', slim ? 'gap-0.5' : 'gap-1')}>
            <IconAction
                icon={House}
                label="К сделке"
                hint="Варианты КП или документы сделки"
                onClick={shell.toHome}
                size={size}
                side="bottom"
            />
            <IconAction
                icon={Landmark}
                label="Реквизиты"
                hint="Реквизиты клиента для договора и счёта"
                pressed={shell.isRequisites}
                onClick={shell.toRequisites}
                size={size}
                side="bottom"
            />
            <IconAction
                icon={UsersRound}
                label="Контакты"
                hint="Контакты сделки и компании: карточки, таблица, новый контакт"
                pressed={shell.isContacts}
                onClick={shell.toContacts}
                size={size}
                side="bottom"
            />
            <IconAction
                icon={Settings}
                label="Настройки"
                hint="Шаблоны документов"
                pressed={shell.isSettings}
                onClick={shell.toSettings}
                size={size}
                side="bottom"
            />
            <IconAction
                icon={RefreshCcw}
                label="Обновить"
                hint="Перечитать сделку и каталог"
                disabled={shell.isReloading}
                onClick={shell.reload}
                size={size}
                side="bottom"
            />
            {/* панель оформления без своих 4 px отступа: в тонкой шапке она не выше кнопок */}
            <div className={cn(slim && '[&>div]:p-0')}>
                <ThemeTogglePanel />
            </div>
        </div>
    );
};
