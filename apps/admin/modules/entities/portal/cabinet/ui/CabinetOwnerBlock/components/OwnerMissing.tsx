'use client';

import type { StartConnectionResult } from '@/modules/entities/connect/model';
import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import { IssuedLinkBox } from '@/modules/entities/portal/people/ui/PeoplePanel/components/dialogs/IssuedLinkBox';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';
import { transferOptions } from '../../../lib/view/owner.view';
import type { CabinetPortalCard } from '../../../model';
import { CabinetNoDomain } from '../../CabinetPanel/components/CabinetNoDomain';
import { OwnerCreateForm } from './OwnerCreateForm';

interface OwnerMissingProps {
    card: CabinetPortalCard;
    /** Владельца только что завели, а карточка ещё не перечиталась. */
    issued: IssuedLinkView | null;
    onStarted: (result: StartConnectionResult) => void;
}

/** Владельца у портала нет: форма или чего ей не хватает. */
export const OwnerMissing = ({
    card: { portalId, clientId, domain, members },
    issued,
    onStarted,
}: OwnerMissingProps) => {
    if (issued) return <IssuedLinkBox link={issued} />;
    if (clientId === null) {
        return (
            <p className="text-sm text-muted-foreground">{TEXT.noClient}</p>
        );
    }
    if (!domain) return <CabinetNoDomain portalId={portalId} />;

    return (
        <OwnerCreateForm
            portalId={portalId}
            clientId={clientId}
            domain={domain}
            hasPeople={transferOptions(members).length > 0}
            onStarted={onStarted}
        />
    );
};
