'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import type { ConnectionBoardPortal } from '../../../model';
import { BoardPortalRow } from './BoardPortalRow';

/** Таблица порталов: сколько готово и что сделать дальше; готовые — внизу. */
export const BoardPortalsCard = ({
    portals,
}: {
    portals: readonly ConnectionBoardPortal[];
}) => (
    <SectionCard title={TEXT.portalsTitle} description={TEXT.portalsText}>
        {portals.length === 0 ? (
            <p className="text-sm text-muted-foreground">{TEXT.portalsNone}</p>
        ) : (
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{TEXT.columnPortal}</TableHead>
                        <TableHead>{TEXT.columnClient}</TableHead>
                        <TableHead>{TEXT.columnProgress}</TableHead>
                        <TableHead>{TEXT.columnNext}</TableHead>
                        <TableHead />
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {portals.map(portal => (
                        <BoardPortalRow key={portal.portalId} portal={portal} />
                    ))}
                </TableBody>
            </Table>
        )}
    </SectionCard>
);
