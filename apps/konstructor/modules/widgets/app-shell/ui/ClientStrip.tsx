'use client';

import { InnChip, ProspectScaleBar } from '@workspace/april-ui/entity';
import { ChipSelect } from '@workspace/april-ui/fields';
import type { useClientHeader } from '../hooks/use-client-header';

type ClientHeader = ReturnType<typeof useClientHeader>;

export interface ClientStripProps {
    prospect: ClientHeader['prospect'];
    status: ClientHeader['status'];
    clientType: ClientHeader['clientType'];
    inn: ClientHeader['inn'];
}

/**
 * Полоска клиента как в «Звонках»: прогноз, статус, тип клиента, ИНН. Поля нет
 * на портале — его блок не рисуется. ИНН ведёт на экран реквизитов: там его
 * записывают и правят.
 */
export const ClientStrip = ({ prospect, status, clientType, inn }: ClientStripProps) => (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        {prospect ? <ProspectScaleBar {...prospect} /> : null}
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
    </div>
);
