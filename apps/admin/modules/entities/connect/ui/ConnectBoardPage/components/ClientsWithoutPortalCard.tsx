'use client';

import Link from 'next/link';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import { connectNewHref } from '../../../consts/connect-routes.const';
import type { ConnectionBoardClient } from '../../../model';

/** Организации, у которых ещё нет портала: «Завести портал». */
export const ClientsWithoutPortalCard = ({
    clients,
}: {
    clients: readonly ConnectionBoardClient[];
}) => (
    <SectionCard title={TEXT.clientsTitle} description={TEXT.clientsText}>
        <ul className="divide-y">
            {clients.map(client => (
                <li
                    key={client.clientId}
                    className="flex flex-wrap items-center justify-between gap-3 py-2"
                >
                    <div className="text-sm">
                        <Link
                            href={`/client/${client.clientId}`}
                            className="font-medium hover:underline"
                        >
                            {client.name}
                        </Link>
                        <p className="text-muted-foreground">
                            {client.email ?? TEXT.clientNoEmail}
                        </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                        <Link href={connectNewHref(client.clientId)}>
                            {TEXT.addPortal}
                        </Link>
                    </Button>
                </li>
            ))}
        </ul>
    </SectionCard>
);
