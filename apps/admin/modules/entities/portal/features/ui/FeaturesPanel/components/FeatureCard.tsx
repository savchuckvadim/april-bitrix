'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { featureStatusView } from '../../../lib/view/feature-status.view';
import type { PortalFeature } from '../../../model';
import { DraftBadge } from './DraftBadge';
import { FeatureRecipientsList } from './FeatureRecipientsList';
import { FeatureRequirements } from './FeatureRequirements';
import { InstallButton } from './InstallButton';

interface FeatureCardProps {
    portalId: number;
    feature: PortalFeature;
}

/** Возможность: статус, что ей нужно, кто получает рассылки и установка. */
export const FeatureCard = ({ portalId, feature }: FeatureCardProps) => {
    const status = featureStatusView(feature.status);

    return (
        <SectionCard
            density="compact"
            title={
                <span className="text-base leading-tight">{feature.title}</span>
            }
            description={feature.description}
            actions={
                <ToneBadge tone={status.tone} variant="soft">
                    {status.label}
                </ToneBadge>
            }
            contentClassName="space-y-4"
        >
            {feature.composition === 'draft' && <DraftBadge />}
            <FeatureRequirements requirements={feature.requirements} />
            {feature.recipients.length > 0 && (
                <FeatureRecipientsList
                    portalId={portalId}
                    recipients={feature.recipients}
                />
            )}
            <InstallButton note={feature.install.note} />
        </SectionCard>
    );
};
