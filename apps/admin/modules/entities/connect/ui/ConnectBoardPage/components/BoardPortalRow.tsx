'use client';

import Link from 'next/link';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import { connectPortalHref } from '../../../consts/connect-routes.const';
import {
    isPortalDone,
    portalBadge,
    portalTitle,
} from '../../../lib/view/board.view';
import { ownerMark } from '../../../lib/view/owner-mark.view';
import type { ConnectionBoardPortal } from '../../../model';
import { BoardStepMarks } from './BoardStepMarks';

/** Строка портала: чей и что с владельцем, сколько готово, что дальше. */
export const BoardPortalRow = ({
    portal,
}: {
    portal: ConnectionBoardPortal;
}) => {
    const done = isPortalDone(portal);
    const badge = portalBadge(portal);
    const owner = ownerMark(portal.steps);
    const { nextStep } = portal;

    return (
        <TableRow className={cn(done && 'opacity-60')}>
            <TableCell className="font-medium">
                <span className="flex flex-wrap items-center gap-2">
                    {portalTitle(portal)}
                    {badge && (
                        <ToneBadge tone={badge.tone} variant="soft" size="sm">
                            {badge.label}
                        </ToneBadge>
                    )}
                </span>
            </TableCell>
            <TableCell>
                {portal.client?.name ?? (
                    <span className="text-muted-foreground">
                        {TEXT.noClient}
                    </span>
                )}
                {owner && <p className="text-xs text-warning">{owner}</p>}
            </TableCell>
            <TableCell>
                <BoardStepMarks portal={portal} />
            </TableCell>
            <TableCell className="min-w-56 whitespace-normal">
                {nextStep ? (
                    <>
                        <p>{nextStep.title}</p>
                        <p className="text-xs text-muted-foreground">
                            {nextStep.hint}
                        </p>
                    </>
                ) : (
                    TEXT.allDone
                )}
            </TableCell>
            <TableCell className="text-right">
                <Button
                    asChild
                    size="sm"
                    variant={done ? 'ghost' : 'outline'}
                >
                    <Link
                        href={connectPortalHref(
                            portal.portalId,
                            nextStep?.code,
                        )}
                    >
                        {done ? TEXT.open : TEXT.proceed}
                    </Link>
                </Button>
            </TableCell>
        </TableRow>
    );
};
