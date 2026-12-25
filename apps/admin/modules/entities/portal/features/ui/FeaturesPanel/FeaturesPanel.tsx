'use client';

import { FEATURES_TEXT as TEXT } from '../../consts/features.const';
import { usePortalFeatures } from '../../lib/hooks/use-portal-features';
import { FeaturesContent } from './components/FeaturesContent';
import { FeaturesError } from './components/FeaturesError';

interface FeaturesPanelProps {
    portalId: number;
}

/**
 * Возможности портала: загрузка, сбой с «Повторить» или сам экран. Сбой
 * повторной загрузки экран не убирает: на нём ещё видно прежнее.
 */
export const FeaturesPanel = ({ portalId }: FeaturesPanelProps) => {
    const { data, error, isLoading, isFetching, refetch } =
        usePortalFeatures(portalId);

    if (isLoading) {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }
    if (!data) {
        return (
            <FeaturesError
                error={error}
                isRetrying={isFetching}
                onRetry={() => void refetch()}
            />
        );
    }
    return <FeaturesContent portalId={portalId} data={data} />;
};
