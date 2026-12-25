import type {
    FeatureRequirement,
    PortalFeature,
    PortalFeaturePart,
    PortalFeatures,
} from '../../model';

/** Возможности для тестов: всё обычное, меняется только нужное. */
export const requirement = (
    patch: Partial<FeatureRequirement> = {},
): FeatureRequirement => ({
    kind: 'widget',
    title: 'Виджет «ОП Звонки»',
    status: 'ok',
    detail: null,
    link: null,
    ...patch,
});

export const feature = (patch: Partial<PortalFeature> = {}): PortalFeature => ({
    code: 'calls',
    part: 'sales',
    title: 'Звонки',
    description: 'Отчёт менеджера после звонка',
    composition: 'known',
    status: 'ready',
    requirements: [requirement()],
    recipients: [],
    install: { available: false, note: 'Появится позже' },
    ...patch,
});

export const SALES_PART: PortalFeaturePart = {
    code: 'sales',
    title: 'Отдел продаж',
    enabled: true,
};

export const SERVICE_PART: PortalFeaturePart = {
    code: 'service',
    title: 'Отдел сервиса',
    enabled: false,
};

export const portalFeatures = (
    features: PortalFeature[],
    parts: PortalFeaturePart[] = [SALES_PART, SERVICE_PART],
): PortalFeatures => ({ parts, features });
