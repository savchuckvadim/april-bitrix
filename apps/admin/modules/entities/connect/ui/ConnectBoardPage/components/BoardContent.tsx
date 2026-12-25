'use client';

import Link from 'next/link';
import { Cable } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import { CONNECT_NEW_PATH } from '../../../consts/connect-routes.const';
import { boardView } from '../../../lib/view/board.view';
import type { ConnectionBoard } from '../../../model';
import { BoardPortalsCard } from './BoardPortalsCard';
import { ClientsWithoutPortalCard } from './ClientsWithoutPortalCard';
import { NewInstallsCard } from './NewInstallsCard';

/** Доска: новые установки, порталы с шагами и клиенты без портала. */
export const BoardContent = ({ board }: { board: ConnectionBoard }) => {
    const view = boardView(board);

    if (view.isEmpty) {
        return (
            <EmptyState
                icon={Cable}
                title={TEXT.emptyTitle}
                description={TEXT.emptyText}
                actions={
                    <Button asChild size="sm">
                        <Link href={CONNECT_NEW_PATH}>{TEXT.start}</Link>
                    </Button>
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            {view.newInstalls.length > 0 && (
                <NewInstallsCard portals={view.newInstalls} />
            )}
            <BoardPortalsCard portals={view.portals} />
            {view.clients.length > 0 && (
                <ClientsWithoutPortalCard clients={view.clients} />
            )}
        </div>
    );
};
