import type {
    FeaturesFilter,
    PortalFeature,
    PortalFeaturePart,
    PortalFeatures,
} from '../../model';
import { filterFeatures } from './features-filter.view';

export interface FeaturesProgress {
    ready: number;
    total: number;
}

/** Часть приложения на экране. */
export interface FeaturePartView {
    code: string;
    title: string;
    isDisabled: boolean;
    /** По всей части: отбор и поиск на счётчик не влияют. */
    progress: FeaturesProgress;
    /** Возможности, подошедшие под отбор и поиск. */
    visible: PortalFeature[];
}

const featuresProgress = (
    features: readonly PortalFeature[],
): FeaturesProgress => ({
    ready: features.filter(feature => feature.status === 'ready').length,
    total: features.length,
});

/**
 * Части по порядку сервера. Если у возможности часть, которой в списке нет,
 * она идёт следом со своим кодом вместо названия и без пометки «не включена»:
 * этого сервер не говорил.
 */
const partsToShow = ({
    parts,
    features,
}: PortalFeatures): PortalFeaturePart[] => {
    const listed = new Set(parts.map(part => part.code));
    const missing = new Set(
        features.map(feature => feature.part).filter(code => !listed.has(code)),
    );
    return [
        ...parts,
        ...Array.from(missing, code => ({ code, title: code, enabled: true })),
    ];
};

/** Части приложения с возможностями; порядок внутри части — порядок сервера. */
export const featureParts = (
    data: PortalFeatures,
    filter: FeaturesFilter,
): FeaturePartView[] =>
    partsToShow(data).map(({ code, title, enabled }) => {
        const features = data.features.filter(({ part }) => part === code);
        return {
            code,
            title,
            isDisabled: !enabled,
            progress: featuresProgress(features),
            visible: filterFeatures(features, filter),
        };
    });

/**
 * Сводка для мастера: готовые среди всех возможностей портала, включая части,
 * которые ему не включены. Данных нет или список пуст — `null`.
 */
export const featuresSummary = (
    data: PortalFeatures | undefined,
): FeaturesProgress | null =>
    data && data.features.length > 0 ? featuresProgress(data.features) : null;
