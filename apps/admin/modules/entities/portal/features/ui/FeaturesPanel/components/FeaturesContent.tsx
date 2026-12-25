'use client';

import { FEATURES_TEXT as TEXT } from '../../../consts/features.const';
import { useFeaturesFilter } from '../../../lib/hooks/use-features-filter';
import type { PortalFeatures } from '../../../model';
import { FeaturePartSection } from './FeaturePartSection';
import { FeaturesToolbar } from './FeaturesToolbar';

interface FeaturesContentProps {
    portalId: number;
    data: PortalFeatures;
}

/** Загруженный экран: поиск и отбор, под ними — части приложения. */
export const FeaturesContent = ({ portalId, data }: FeaturesContentProps) => {
    const filter = useFeaturesFilter(data);

    if (filter.parts.length === 0) {
        return <p className="text-sm text-muted-foreground">{TEXT.empty}</p>;
    }

    return (
        <div className="space-y-6">
            <FeaturesToolbar filter={filter} />
            {filter.parts.map(part => (
                <FeaturePartSection
                    key={part.code}
                    portalId={portalId}
                    part={part}
                />
            ))}
        </div>
    );
};
