'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { CONNECT_BOARD_PATH } from '@/modules/entities/connect/consts/connect-routes.const';
import { useConnectionBoard } from '@/modules/entities/connect/lib/hooks/use-connection-board';
import { unfinishedPortals } from '@/modules/entities/connect/lib/view/board.view';
import { DASHBOARD_TEXT, UNFINISHED_LIMIT } from '../../consts/dashboard.const';
import { UnfinishedRow } from './UnfinishedRow';

const TEXT = DASHBOARD_TEXT.unfinished;

/** «Что не доделано»: порталы, у которых есть следующий шаг. Нет таких — блока нет. */
export const UnfinishedCard = () => {
    const { data, isError } = useConnectionBoard();
    const portals = unfinishedPortals(data?.portals ?? [], UNFINISHED_LIMIT);
    const failed = isError && !data;

    if (portals.length === 0 && !failed) return null;

    return (
        <SectionCard
            title={TEXT.title}
            description={TEXT.description}
            actions={
                <Button asChild variant="ghost" size="sm">
                    <Link href={CONNECT_BOARD_PATH}>
                        {TEXT.all}
                        <ArrowRight className="size-4" />
                    </Link>
                </Button>
            }
        >
            {failed ? (
                <p className="text-sm text-muted-foreground">{TEXT.failed}</p>
            ) : (
                <ul className="divide-y">
                    {portals.map(portal => (
                        <UnfinishedRow key={portal.portalId} portal={portal} />
                    ))}
                </ul>
            )}
        </SectionCard>
    );
};
