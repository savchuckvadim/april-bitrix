import type {
    PortalViewIndicator,
    PortalViewIndicatorGroup,
} from '@/modules/feature/portal-view';
import {
    defaultIconOfKey,
    type ReportColumnIconCode,
    type ReportTableViewSettings,
} from '@/modules/feature/report-table-view';
import type { IndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import { MY_TABLE_GROUPS } from '../consts/report-settings-my-table.consts';

/**
 * Строки раздела «Моя таблица»: показатели портала (каталог «Настроек
 * отчёта» — события, звонки, колонки планов) с названием для показа,
 * иконкой по умолчанию и своей, отметкой заливки. Связь с колонками
 * таблиц — по ключу показателя, не по названию.
 */

export interface MyTableColumnView {
    /** Ключ колонки: `ev:…`, `call:…`, `plan:…`. */
    key: string;
    name: string;
    /** Иконка по типу показателя; у неизвестного — нет. */
    defaultIcon: ReportColumnIconCode | null;
    /** Своя иконка; нет — по типу показателя. */
    ownIcon: ReportColumnIconCode | null;
    filled: boolean;
}

export interface MyTableGroupView {
    group: PortalViewIndicatorGroup;
    columns: MyTableColumnView[];
}

/** Группы показателей с их колонками; пустая группа не показывается. */
export const myTableGroupViews = (
    indicators: readonly PortalViewIndicator[],
    settings: ReportTableViewSettings,
    labelOf: IndicatorLabeler,
): MyTableGroupView[] => {
    const filled = new Set(settings.filled);
    return MY_TABLE_GROUPS.flatMap(group => {
        const columns = indicators
            .filter(indicator => indicator.group === group)
            .map(indicator => ({
                key: indicator.key,
                name: labelOf(indicator.key, indicator.name),
                defaultIcon: defaultIconOfKey(indicator.key),
                ownIcon: settings.icons[indicator.key] ?? null,
                filled: filled.has(indicator.key),
            }));
        return columns.length > 0 ? [{ group, columns }] : [];
    });
};
