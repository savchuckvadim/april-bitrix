'use client';

import Link from 'next/link';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import { connectPortalHref } from '../../../consts/connect-routes.const';
import { portalTitle } from '../../../lib/view/board.view';
import type { ConnectionBoardPortal } from '../../../model';

/** Порталы, где клиент установил приложение сам и ждёт одобрения. */
export const NewInstallsCard = ({
    portals,
}: {
    portals: readonly ConnectionBoardPortal[];
}) => (
    <SectionCard
        title={TEXT.installsTitle}
        description={TEXT.installsText}
        tone="warning"
        accent
    >
        <ul className="divide-y">
            {portals.map(portal => (
                <li
                    key={portal.portalId}
                    className="flex flex-wrap items-center justify-between gap-3 py-2"
                >
                    <div className="text-sm">
                        <p className="font-medium">{portalTitle(portal)}</p>
                        {portal.client && (
                            <p className="text-muted-foreground">
                                {portal.client.name}
                            </p>
                        )}
                    </div>
                    <Button asChild size="sm">
                        <Link href={connectPortalHref(portal.portalId)}>
                            {TEXT.open}
                        </Link>
                    </Button>
                </li>
            ))}
        </ul>
    </SectionCard>
);
