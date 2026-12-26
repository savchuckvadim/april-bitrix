'use client';

import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import { ownerLetterKind } from '../../../lib/view/owner.view';
import type { CabinetMember } from '../../../model';
import { OwnerEmployee } from './OwnerEmployee';
import { OwnerIdentity } from './OwnerIdentity';
import { OwnerLetter } from './OwnerLetter';
import { OwnerTransfer } from './OwnerTransfer';

interface OwnerCardProps {
    portalId: number;
    owner: CabinetMember;
    /** Все участники портала: из них выбирают, кому передать права. */
    members: readonly CabinetMember[];
    issued: IssuedLinkView | null;
    onIssued: (link: IssuedLinkView) => void;
}

/** Владелец портала: кто он, письмо, связь с Битрикс24 и передача прав. */
export const OwnerCard = ({
    portalId,
    owner,
    members,
    issued,
    onIssued,
}: OwnerCardProps) => {
    const letter = ownerLetterKind(owner);

    return (
        <div className="flex flex-col gap-4">
            <OwnerIdentity owner={owner} />
            {letter && (
                <OwnerLetter
                    portalId={portalId}
                    membershipId={owner.id}
                    kind={letter}
                    issued={issued}
                    onIssued={onIssued}
                />
            )}
            <div className="border-t pt-4">
                {/* key: связь сменилась — выбор начинается с новой. */}
                <OwnerEmployee
                    key={owner.bitrixUserId ?? 'none'}
                    portalId={portalId}
                    owner={owner}
                />
            </div>
            <div className="border-t pt-4">
                <OwnerTransfer portalId={portalId} members={members} />
            </div>
        </div>
    );
};
