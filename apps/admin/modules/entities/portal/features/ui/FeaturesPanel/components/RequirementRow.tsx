import { ToneBadge } from '@workspace/april-ui/badges';
import { GuideLink } from '@/modules/shared/ui/guide';
import { requirementStatusView } from '../../../lib/view/feature-status.view';
import type { FeatureRequirement } from '../../../model';

interface RequirementRowProps {
    requirement: FeatureRequirement;
}

/** Одно требование: стоит ли, пояснение и где это ставится. */
export const RequirementRow = ({ requirement }: RequirementRowProps) => {
    const { title, detail, link } = requirement;
    const status = requirementStatusView(requirement.status);

    return (
        <li className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
                <ToneBadge tone={status.tone} variant="soft" size="sm">
                    {status.label}
                </ToneBadge>
                <span className="text-sm">{title}</span>
            </div>
            {detail && (
                <p className="text-sm text-muted-foreground">{detail}</p>
            )}
            {link && <GuideLink link={link} />}
        </li>
    );
};
