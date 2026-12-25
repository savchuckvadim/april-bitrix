import Link from 'next/link';
import { Button } from '@workspace/ui/components/button';
import { connectPortalHref } from '@/modules/entities/connect/consts/connect-routes.const';
import { portalTitle } from '@/modules/entities/connect/lib/view/board.view';
import type { ConnectionBoardPortal } from '@/modules/entities/connect/model';
import { DASHBOARD_TEXT } from '../../consts/dashboard.const';

const TEXT = DASHBOARD_TEXT.unfinished;

/** Недоделанный портал: чей он, какой шаг следующий и «Продолжить». */
export const UnfinishedRow = ({
    portal,
}: {
    portal: ConnectionBoardPortal;
}) => (
    <li className="flex flex-wrap items-center justify-between gap-3 py-2">
        <div className="min-w-0 text-sm">
            <p>
                <span className="font-medium">{portalTitle(portal)}</span>
                <span className="text-muted-foreground">
                    {' · '}
                    {portal.client?.name ?? TEXT.noClient}
                </span>
            </p>
            {portal.nextStep && (
                <p className="text-muted-foreground">
                    {TEXT.nextStep(portal.nextStep.title)}
                </p>
            )}
        </div>
        <Button asChild size="sm" variant="outline">
            <Link
                href={connectPortalHref(
                    portal.portalId,
                    portal.nextStep?.code,
                )}
            >
                {TEXT.proceed}
            </Link>
        </Button>
    </li>
);
