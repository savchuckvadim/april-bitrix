import { portalPeopleHref } from '@/modules/entities/portal/people/consts/people-routes.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import { CABINET_PEOPLE_TEXT as TEXT } from '../../../consts/cabinet.const';
import { membersSummary } from '../../../lib/view/cabinet-role';
import type { CabinetMember } from '../../../model';

interface CabinetPeopleSummaryProps {
    portalId: number;
    members: readonly CabinetMember[];
}

/** Люди портала коротко: сколько с доступом, кто владелец — и ссылка на список. */
export const CabinetPeopleSummary = ({
    portalId,
    members,
}: CabinetPeopleSummaryProps) => {
    const { active, pending, owner } = membersSummary(members);

    return (
        <div className="flex flex-col gap-2">
            <h4 className="text-sm font-medium">{TEXT.title}</h4>
            <p className="text-sm">
                {[
                    TEXT.active(active),
                    owner === null ? TEXT.noOwner : TEXT.owner(owner),
                    ...(pending > 0 ? [TEXT.pending(pending)] : []),
                ].join(' · ')}
            </p>
            <p className="text-sm text-muted-foreground">{TEXT.hint}</p>
            <GuideLink
                link={{ title: TEXT.link, href: portalPeopleHref(portalId) }}
            />
        </div>
    );
};
