import type { AppWidget } from '../../model';

/** Виджет для тестов: всё по умолчанию, меняется только нужное. */
export const appWidget = (patch: Partial<AppWidget> = {}): AppWidget => ({
    code: 'event-sales',
    product: 'sales',
    description: 'Виджет звонков и событий',
    title: {
        value: 'ОП Звонки',
        defaultValue: 'ОП Звонки',
        source: 'default',
    },
    frontUrl: {
        value: 'https://front.test/sales',
        defaultValue: 'https://front.test/sales',
        source: 'env',
    },
    places: {
        value: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
        defaultValue: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
        source: 'default',
    },
    recommendedPlaces: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
    updatedAt: null,
    updatedBy: null,
    ...patch,
});
