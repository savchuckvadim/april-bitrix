'use client';

import Link from 'next/link';
import { AButton } from '@workspace/april-ui';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';
import { useDetachCabinetClient } from '../../../lib/hooks/use-cabinet';
import type { CabinetPortalCard } from '../../../model';

interface CabinetOrganizationProps {
    card: CabinetPortalCard;
    clientId: number;
    onDetached: () => void;
}

/** Организация портала: чья она, страница клиента и «Отвязать». */
export const CabinetOrganization = ({
    card,
    clientId,
    onDetached,
}: CabinetOrganizationProps) => {
    const detach = useDetachCabinetClient(card.portalId);

    const ask = () => {
        if (!window.confirm(TEXT.clientDetachConfirm)) return;
        detach.mutate(undefined, { onSuccess: onDetached });
    };

    return (
        <div className="flex flex-col gap-2">
            <h4 className="text-sm font-medium">{TEXT.clientTitle}</h4>
            <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium">{card.organization}</span>
                <span className="text-muted-foreground">#{clientId}</span>
                <Link
                    href={`/client/${clientId}`}
                    className="text-primary hover:underline"
                >
                    {TEXT.clientOpen}
                </Link>
                <AButton
                    title={TEXT.clientDetach}
                    size="small"
                    color="grey"
                    isActive={!detach.isPending}
                    clickHendler={ask}
                />
            </div>
        </div>
    );
};
