import { FEATURE_CARD_TEXT as TEXT } from '../../../consts/features.const';
import type { FeatureRequirement } from '../../../model';
import { RequirementRow } from './RequirementRow';

interface FeatureRequirementsProps {
    requirements: readonly FeatureRequirement[];
}

/** «Что нужно» возможности — в порядке сервера. */
export const FeatureRequirements = ({
    requirements,
}: FeatureRequirementsProps) => (
    <div className="space-y-2">
        <h3 className="text-sm font-medium">{TEXT.requirements}</h3>
        {requirements.length > 0 ? (
            <ul className="space-y-3">
                {requirements.map(requirement => (
                    <RequirementRow
                        key={`${requirement.kind}:${requirement.title}`}
                        requirement={requirement}
                    />
                ))}
            </ul>
        ) : (
            <p className="text-sm text-muted-foreground">
                {TEXT.noRequirements}
            </p>
        )}
    </div>
);
