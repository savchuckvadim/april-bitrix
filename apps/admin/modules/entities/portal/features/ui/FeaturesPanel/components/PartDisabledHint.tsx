import { GuideLink } from '@/modules/shared/ui/guide';
import { featuresLinks } from '../../../consts/features-routes.const';
import { FEATURES_TEXT as TEXT } from '../../../consts/features.const';

/** Часть порталу не включена: где её включить. */
export const PartDisabledHint = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-sm text-muted-foreground">{TEXT.partDisabledHint}</p>
        <GuideLink
            link={{
                title: TEXT.partDisabledLink,
                href: featuresLinks.settings(portalId),
            }}
        />
    </div>
);
