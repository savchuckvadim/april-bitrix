'use client';

import {
    FilePlus,
    Files,
    House,
    Landmark,
    Receipt,
    RefreshCcw,
    Settings,
    UsersRound,
} from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { ThemeTogglePanel } from '@workspace/theme';
import { NewVariantConfirmDialog } from '@/modules/features/complect-variant-select';
import { useAppShell } from '../hooks/use-app-shell';

/**
 * Правый край шапки: «домой», служебные разделы, обновление, оформление.
 * Один угол на всё приложение — как в «Звонках».
 */
export const ShellActions = () => {
    const shell = useAppShell();

    return (
        <div className="ml-auto flex shrink-0 items-center gap-1">
            <IconAction
                icon={House}
                label="К сделке"
                hint="Варианты КП или документы сделки"
                onClick={shell.toHome}
                size="md"
                side="bottom"
            />
            {shell.hasVariantList ? (
                <IconAction
                    icon={Files}
                    label="Варианты"
                    hint="Выбрать другой вариант КП сделки"
                    pressed={shell.isVariants}
                    onClick={shell.toVariants}
                    size="md"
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
                        size="md"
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
                    size="md"
                    side="bottom"
                />
            ) : null}
            <IconAction
                icon={Landmark}
                label="Реквизиты"
                hint="Реквизиты клиента для договора и счёта"
                pressed={shell.isRequisites}
                onClick={shell.toRequisites}
                size="md"
                side="bottom"
            />
            <IconAction
                icon={UsersRound}
                label="Контакты"
                hint="Контакты сделки и компании: карточки, таблица, новый контакт"
                pressed={shell.isContacts}
                onClick={shell.toContacts}
                size="md"
                side="bottom"
            />
            <IconAction
                icon={Settings}
                label="Настройки"
                hint="Шаблоны документов"
                pressed={shell.isSettings}
                onClick={shell.toSettings}
                size="md"
                side="bottom"
            />
            <IconAction
                icon={RefreshCcw}
                label="Обновить"
                hint="Перечитать сделку и каталог"
                disabled={shell.isReloading}
                onClick={shell.reload}
                size="md"
                side="bottom"
            />
            <ThemeTogglePanel />
        </div>
    );
};
