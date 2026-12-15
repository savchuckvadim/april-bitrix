import type { PortalViewIndicatorGroup } from '@/modules/feature/portal-view';

/** Группы показателей раздела «Моя таблица» — в порядке показа. */
export const MY_TABLE_GROUPS = [
    'events',
    'callings',
    'plans',
] as const satisfies readonly PortalViewIndicatorGroup[];

/** Значение выбора иконки «по типу показателя». */
export const MY_TABLE_ICON_DEFAULT = 'default';
