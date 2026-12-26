'use client';

import { useState } from 'react';
import { ownerLinkView } from '@/modules/entities/connect/lib/view/start-result.view';
import type { StartConnectionResult } from '@/modules/entities/connect/model';
import { portalPeopleHref } from '@/modules/entities/portal/people/consts/people-routes.const';
import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import { GuideLink } from '@/modules/shared/ui/guide';
import { OWNER_TEXT as TEXT } from '../../consts/owner.const';
import { currentOwner } from '../../lib/view/cabinet-role';
import type { CabinetPortalCard } from '../../model';
import { OwnerCard } from './components/OwnerCard';
import { OwnerMissing } from './components/OwnerMissing';

/** Чья ссылка: права передали — новому владельцу её не показываем. */
interface OwnerIssuedLink {
    membershipId: string;
    link: IssuedLinkView;
}

/**
 * Шаг «Владелец»: владелец портала или форма, чтобы его завести. Выпущенная
 * ссылка живёт здесь: завели — вместо формы появляется карточка владельца, и
 * ссылка ушла бы вместе с формой.
 */
export const CabinetOwnerBlock = ({ card }: { card: CabinetPortalCard }) => {
    const [issued, setIssued] = useState<OwnerIssuedLink | null>(null);
    const { portalId, members } = card;
    const owner = currentOwner(members);

    const takeStarted = ({ owner: started }: StartConnectionResult) => {
        const link = started ? ownerLinkView(started) : null;
        if (started && link) {
            setIssued({ membershipId: started.membershipId, link });
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {owner ? (
                <OwnerCard
                    key={owner.id}
                    portalId={portalId}
                    owner={owner}
                    members={members}
                    issued={
                        issued?.membershipId === owner.id ? issued.link : null
                    }
                    onIssued={link =>
                        setIssued({ membershipId: owner.id, link })
                    }
                />
            ) : (
                <OwnerMissing
                    card={card}
                    issued={issued?.link ?? null}
                    onStarted={takeStarted}
                />
            )}
            <GuideLink
                link={{
                    title: TEXT.peopleLink,
                    href: portalPeopleHref(portalId),
                }}
            />
        </div>
    );
};
