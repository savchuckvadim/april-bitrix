import type { FeatureStatus } from './features';

/** Отбор на экране; возможности без данных видны только под «Все». */
export type FeatureStatusFilter = 'all' | Exclude<FeatureStatus, 'unknown'>;

export interface FeaturesFilter {
    /** Кусок названия возможности. */
    query: string;
    status: FeatureStatusFilter;
}
