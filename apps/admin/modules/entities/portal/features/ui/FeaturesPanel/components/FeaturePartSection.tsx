'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { FEATURES_TEXT as TEXT } from '../../../consts/features.const';
import type { FeaturePartView } from '../../../lib/view/feature-parts.view';
import { FeatureCard } from './FeatureCard';
import { PartDisabledHint } from './PartDisabledHint';

interface FeaturePartSectionProps {
    portalId: number;
    part: FeaturePartView;
}

/** Часть приложения: сколько готово, включена ли порталу и её возможности. */
export const FeaturePartSection = ({
    portalId,
    part,
}: FeaturePartSectionProps) => {
    const { title, isDisabled, progress, visible } = part;

    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{title}</h2>
                <ToneBadge>
                    {TEXT.progress(progress.ready, progress.total)}
                </ToneBadge>
                {isDisabled && (
                    <ToneBadge tone="warning" variant="soft">
                        {TEXT.partDisabled}
                    </ToneBadge>
                )}
            </div>
            {isDisabled && <PartDisabledHint portalId={portalId} />}
            {visible.length > 0 ? (
                <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {visible.map(feature => (
                        <FeatureCard
                            key={feature.code}
                            portalId={portalId}
                            feature={feature}
                        />
                    ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">
                    {progress.total === 0 ? TEXT.emptyPart : TEXT.nothingFound}
                </p>
            )}
        </section>
    );
};
