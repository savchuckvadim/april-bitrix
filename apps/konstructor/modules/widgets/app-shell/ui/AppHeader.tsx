'use client';

import { cn } from '@workspace/ui/lib/utils';
import { ProviderChip } from '@/modules/features/provider-select';
import { useClientHeader } from '../hooks/use-client-header';
import { ClientIdentity } from './ClientIdentity';
import { ClientStrip } from './ClientStrip';
import { ShellActions } from './ShellActions';

export interface AppHeaderProps {
    /** Тонкая шапка вкладки карточки CRM */
    slim?: boolean;
}

/**
 * Шапка приложения — родственная шапке «Звонков» и на тех же компонентах
 * (@workspace/april-ui/entity): кто клиент, прогноз, статус, ИНН, поставщик
 * документов (на кого всё делается) и действия.
 * Одна над всеми экранами, при переходах не пересоздаётся. `slim` — тонкая
 * шапка вкладки карточки CRM: меньше отступы, название и иконки.
 */
export const AppHeader = ({ slim = false }: AppHeaderProps) => {
    const client = useClientHeader();

    return (
        <header className="z-20 shrink-0 border-b bg-background">
            <div
                className={cn(
                    'flex min-w-0 flex-wrap items-center',
                    slim ? 'gap-x-3 gap-y-1 px-3 py-1' : 'gap-x-4 gap-y-2 px-4 py-2 lg:px-6',
                )}
            >
                <ClientIdentity
                    title={client.identity.title}
                    href={client.identity.href}
                    kindLabel={client.identity.kindLabel}
                    deal={client.deal}
                    slim={slim}
                />
                {/* в тонкой шапке полоса чипов прокручивается, а поставщик выбирается только здесь: держим его на виду */}
                {slim ? <ProviderChip slim /> : null}
                <ClientStrip
                    prospect={client.prospect}
                    status={client.status}
                    clientType={client.clientType}
                    inn={client.inn}
                    slim={slim}
                >
                    {slim ? null : <ProviderChip />}
                </ClientStrip>
                <ShellActions slim={slim} />
            </div>
        </header>
    );
};
