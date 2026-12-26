'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ClientResponseDto } from '@workspace/nest-admin-api';
import { Button } from '@workspace/ui/components/button';
import { CONNECT_NEW_PATH } from '@/modules/entities/connect/consts/connect-routes.const';
import { useConnectionBoard } from '@/modules/entities/connect/lib/hooks/use-connection-board';
import { ownerMarks } from '@/modules/entities/connect/lib/view/owner-mark.view';
import { usePortals } from '@/modules/entities/portal';
import { ALL_CLIENTS_PARAMS } from '../../consts/client.const';
import { portalsByClient } from '../../lib/client-portals';
import { useClients } from '../../lib/hooks';
import { ClientTable } from '../../ui/client-table';

/**
 * «Клиенты» — организации, которым принадлежат порталы. Все, без фильтра по
 * статусу: и заведённые вручную, и пришедшие заявкой из приложения. Чего не
 * хватает владельцам порталов, говорит доска подключений; она не загрузилась —
 * список работает без отметок.
 */
export function ClientList() {
    const router = useRouter();
    const { data: clients, isLoading } = useClients(ALL_CLIENTS_PARAMS);
    const { data: portals } = usePortals();
    const { data: board } = useConnectionBoard();

    const clientPortals = useMemo(
        () => portalsByClient(portals ?? [], ownerMarks(board?.portals ?? [])),
        [portals, board],
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <h1 className="text-xl font-semibold">Клиенты</h1>
                    <p className="text-sm text-muted-foreground">
                        Организации, которым принадлежат порталы. Нового клиента удобнее заводить сразу с порталом
                        и владельцем кабинета —{' '}
                        <Link href={CONNECT_NEW_PATH} className="text-primary hover:underline">
                            Новое подключение
                        </Link>
                        .{' '}
                        <Link href="/marketplace/cabinet-guide" className="text-primary hover:underline">
                            Путеводитель
                        </Link>
                    </p>
                </div>
                <Button onClick={() => router.push('/client/new')}>Создать клиента</Button>
            </div>

            <ClientTable
                data={Array.isArray(clients) ? clients : []}
                portalsByClient={clientPortals}
                isLoading={isLoading}
                onRowClick={(client: ClientResponseDto) => router.push(`/client/${client.id}`)}
                onEdit={(client: ClientResponseDto) => router.push(`/client/${client.id}/edit`)}
            />
        </div>
    );
}
