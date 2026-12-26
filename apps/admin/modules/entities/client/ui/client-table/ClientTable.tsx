'use client';

import { ClientResponseDto } from '@workspace/nest-admin-api';
import { Button } from '@workspace/ui/components/button';
import { DataTable, Column } from '@/modules/shared/ui/data-table';
import type { ClientPortalItem } from '../../lib/client-portals';

interface ClientTableProps {
    data: ClientResponseDto[];
    /** Порталы с отметками о владельце по id клиента. */
    portalsByClient: ReadonlyMap<number, ClientPortalItem[]>;
    isLoading?: boolean;
    onRowClick?: (item: ClientResponseDto) => void;
    onEdit?: (item: ClientResponseDto) => void;
}

const formatDate = (value: string | null | undefined): string =>
    value ? new Date(value).toLocaleDateString('ru-RU') : '—';

/** Статус словами: `active` — «действует», незнакомый — как есть. */
const statusText = ({ is_active, status }: ClientResponseDto): string => {
    if (is_active === false) return 'отключён';
    return !status || status === 'active' ? 'действует' : status;
};

/**
 * Клиенты (организации): название, email, порталы, статус. Удаления нет:
 * у порталов клиента в БД каскадное удаление.
 */
export function ClientTable({ data, portalsByClient, isLoading, onRowClick, onEdit }: ClientTableProps) {
    const columns: Column<ClientResponseDto>[] = [
        {
            id: 'name',
            header: 'Организация',
            cell: row => (
                <div>
                    <div className="font-medium">{row.name}</div>
                    <div className="text-xs text-muted-foreground">#{row.id}</div>
                </div>
            ),
        },
        {
            id: 'email',
            header: 'Email',
            cell: row => row.email ?? <span className="text-muted-foreground">—</span>,
        },
        {
            id: 'portals',
            header: 'Порталы',
            cell: row => {
                const portals = portalsByClient.get(Number(row.id)) ?? [];
                return portals.length ? (
                    <div className="space-y-0.5 text-sm">
                        {portals.map(({ portalId, domain, ownerMark }) => (
                            <div key={portalId}>
                                {domain}
                                {ownerMark && <span className="text-xs text-warning"> · {ownerMark}</span>}
                            </div>
                        ))}
                    </div>
                ) : (
                    <span className="text-sm text-warning">нет портала</span>
                );
            },
        },
        {
            id: 'status',
            header: 'Статус',
            cell: statusText,
            className: 'w-32',
        },
        {
            id: 'created_at',
            header: 'Заведён',
            cell: row => formatDate(row.created_at as string | null | undefined),
            className: 'w-28',
        },
        {
            id: 'actions',
            header: '',
            cell: row =>
                onEdit ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={event => {
                            event.stopPropagation();
                            onEdit(row);
                        }}
                    >
                        Изменить
                    </Button>
                ) : null,
            className: 'w-28',
        },
    ];

    return (
        <DataTable
            data={data}
            columns={columns}
            isLoading={isLoading}
            emptyMessage="Клиентов пока нет"
            onRowClick={onRowClick}
        />
    );
}
