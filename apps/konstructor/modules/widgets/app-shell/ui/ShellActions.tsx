'use client';

import {
    FilePlus,
    Files,
    House,
    Landmark,
    Maximize2,
    Receipt,
    RefreshCcw,
    Settings,
    UsersRound,
} from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { ThemeTogglePanel } from '@workspace/theme';
import { NewVariantConfirmDialog } from '@/modules/features/complect-variant-select';
import { cn } from '@workspace/ui/lib/utils';
import { useAppShell } from '../hooks/use-app-shell';

export interface ShellActionsProps {
    /** Мельче кнопки (24 вместо 32 px) */
    slim?: boolean;
}

/**
 * Правый край шапки: «домой», служебные разделы, обновление, оформление.
 * Один угол на всё приложение — как в «Звонках». `slim` — мельче кнопки (24 вместо 32 px).
 * Во вкладке карточки рядом с обновлением стоит «Развернуть на весь экран».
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
            {shell.hasVariantList ? (
                <IconAction
                    icon={Files}
                    label="Варианты"
                    hint="Выбрать другой вариант КП сделки"
                    pressed={shell.isVariants}
                    onClick={shell.toVariants}
                    size={size}
                    side="bottom"
                />
            ) : null}
            {shell.newVariant.isAvailable ? (
                <>
                    <IconAction
                        icon={FilePlus}
                        label="Новый вариант"
                        hint="Начать новый вариант КП: сборка сбрасывается, регион и налог остаются"
                        disabled={shell.newVariant.isBusy || !shell.newVariant.isReady}
                        onClick={shell.newVariant.request}
                        size={size}
                        side="bottom"
                    />
                    <NewVariantConfirmDialog newVariant={shell.newVariant} />
                </>
            ) : null}
            {shell.hasInvoices ? (
                <IconAction
                    icon={Receipt}
                    label="Счета"
                    hint="Выставленные счета сделки по вариантам: оплата, актуальность, аннулирование"
                    pressed={shell.isInvoices}
                    onClick={shell.toInvoices}
                    size={size}
                    side="bottom"
                />
            ) : null}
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
            {shell.frameExpand.isAvailable ? (
                <IconAction
                    icon={Maximize2}
                    label="Развернуть на весь экран"
                    hint="Прокрутить карточку к шапке приложения и подогнать высоту под окно"
                    disabled={shell.frameExpand.isBusy}
                    onClick={shell.frameExpand.run}
                    size={size}
                    side="bottom"
                />
            ) : null}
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
