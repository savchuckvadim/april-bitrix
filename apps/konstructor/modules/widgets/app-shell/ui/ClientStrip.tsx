'use client';

import type { ReactNode } from 'react';
import { InnChip, ProspectScaleBar } from '@workspace/april-ui/entity';
import { ChipSelect } from '@workspace/april-ui/fields';
import { cn } from '@workspace/ui/lib/utils';
import type { useClientHeader } from '../hooks/use-client-header';
import { ProspectChip } from './ProspectChip';

type ClientHeader = ReturnType<typeof useClientHeader>;

export interface ClientStripProps {
    prospect: ClientHeader['prospect'];
    status: ClientHeader['status'];
    clientType: ClientHeader['clientType'];
    inn: ClientHeader['inn'];
    /**
     * Тонкая шапка: чипы в одну строку с прокруткой (полоса скрыта), прогноз
     * чипом со шкалой во всплывающем слое. Полоса занимает остаток строки
     * (flex-1 basis-0): сколько бы чипов ни было, на вторую строку она не уходит
     * и шапку выше не делает.
     */
    slim?: boolean;
    /** Чипы в конце полосы (поставщик документов): в тонкой шапке прокручиваются вместе с остальными */
    children?: ReactNode;
}

/**
 * Полоска клиента как в «Звонках»: прогноз, статус, тип клиента, ИНН. Поля нет
 * на портале — его блок не рисуется. ИНН ведёт в правку на экране реквизитов:
 * там его записывают и правят. В конце полосы — чипы, переданные детьми.
 */
export const ClientStrip = ({ prospect, status, clientType, inn, slim = false, children }: ClientStripProps) => (
    <div
        className={cn(
            'flex min-w-0 items-center gap-x-4 gap-y-1',
            slim
                ? 'min-w-0 flex-1 basis-0 flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0'
                : 'flex-wrap',
        )}
    >
        {prospect ? slim ? <ProspectChip prospect={prospect} /> : <ProspectScaleBar {...prospect} /> : null}
        {status ? (
            <ChipSelect
                value={status.value}
                options={status.options}
                disabled={status.isLoading}
                onChange={status.select}
                ariaLabel="Статус клиента"
            />
        ) : null}
        {clientType ? (
            <ChipSelect
                value={clientType.value}
                options={clientType.options}
                disabled={clientType.isLoading}
                onChange={clientType.select}
                placeholder="Тип клиента"
                ariaLabel="Тип клиента"
            />
        ) : null}
        {inn ? (
            <InnChip value={inn.value} onEdit={inn.edit} echoWhenEmpty={inn.isRequired} />
        ) : null}
        {children}
    </div>
);
