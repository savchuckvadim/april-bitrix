import { includesWords } from '@/modules/shared/lib/search-words';
import { FEATURE_STATUS_FILTERS } from '../../consts/features.const';
import type {
    FeaturesFilter,
    FeatureStatusFilter,
    PortalFeature,
} from '../../model';

export const filterFeatures = (
    features: readonly PortalFeature[],
    { query, status }: FeaturesFilter,
): PortalFeature[] =>
    features.filter(
        feature =>
            (status === 'all' || feature.status === status) &&
            includesWords(feature.title, query),
    );

/** Сколько возможностей под каждым чипом статуса при текущем запросе. */
export const statusCounts = (
    features: readonly PortalFeature[],
    query: string,
): Map<FeatureStatusFilter, number> =>
    new Map(
        FEATURE_STATUS_FILTERS.map(status => [
            status,
            filterFeatures(features, { query, status }).length,
        ]),
    );

/** Отбор по нажатому чипу; незнакомое значение ничего не меняет. */
export const statusFilterOf = (
    id: string,
    current: FeatureStatusFilter,
): FeatureStatusFilter =>
    FEATURE_STATUS_FILTERS.find(status => status === id) ?? current;
