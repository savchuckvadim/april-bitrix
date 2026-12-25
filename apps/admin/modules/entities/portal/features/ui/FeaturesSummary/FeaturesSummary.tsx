'use client';

import { GuideLink } from '@/modules/shared/ui/guide';
import { portalFeaturesHref } from '../../consts/features-routes.const';
import { FEATURES_SUMMARY_TEXT as TEXT } from '../../consts/features.const';
import { usePortalFeatures } from '../../lib/hooks/use-portal-features';
import { featuresSummary } from '../../lib/view/feature-parts.view';

/**
 * Сколько возможностей портала готово и ссылка на вкладку — для шага мастера.
 * Пока данные едут и при любом сбое не показывает ничего: шаг делается и без
 * сводки, а причину сбоя скажет сама вкладка.
 */
export const FeaturesSummary = ({ portalId }: { portalId: number }) => {
    const { data } = usePortalFeatures(portalId);
    const summary = featuresSummary(data);
    if (summary === null) return null;

    return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t pt-3">
            <p className="text-sm">
                {TEXT.progress(summary.ready, summary.total)}
            </p>
            <GuideLink
                link={{ title: TEXT.link, href: portalFeaturesHref(portalId) }}
            />
        </div>
    );
};
