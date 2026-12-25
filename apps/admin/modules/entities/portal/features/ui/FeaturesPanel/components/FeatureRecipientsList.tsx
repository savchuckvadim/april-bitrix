import { GuideLink } from '@/modules/shared/ui/guide';
import { featuresLinks } from '../../../consts/features-routes.const';
import { FEATURE_CARD_TEXT as TEXT } from '../../../consts/features.const';
import type { FeatureRecipients } from '../../../model';

interface FeatureRecipientsListProps {
    portalId: number;
    recipients: readonly FeatureRecipients[];
}

/**
 * Сколько людей получает рассылки возможности и где их выбрать. По строке на
 * рассылку: люди в них могут повторяться, складывать числа нельзя.
 */
export const FeatureRecipientsList = ({
    portalId,
    recipients,
}: FeatureRecipientsListProps) => (
    <div className="space-y-0.5">
        {recipients.map(({ code, title, count }) => (
            <p key={code} className="text-sm">
                {TEXT.recipients(title, count)}
            </p>
        ))}
        <GuideLink
            link={{
                title: TEXT.recipientsLink,
                href: featuresLinks.people(portalId),
            }}
        />
    </div>
);
