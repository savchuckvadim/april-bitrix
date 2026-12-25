import { WIDGET_GROUPS } from '../../consts/app-widgets.const';
import type { AppWidget, WidgetCatalog } from '../../model';

export interface WidgetGroupView {
    title: string;
    widgets: AppWidget[];
}

/** Виджеты по отделам; внутри отдела — порядок сервера, пустого отдела нет. */
export const widgetGroups = (
    widgets: readonly AppWidget[],
): WidgetGroupView[] =>
    WIDGET_GROUPS.map(({ product, title }) => ({
        title,
        widgets: widgets.filter(widget => widget.product === product),
    })).filter(group => group.widgets.length > 0);

/** Справочник с обновлённым виджетом: остальные — те же самые объекты. */
export const replaceWidget = (
    catalog: WidgetCatalog,
    saved: AppWidget,
): WidgetCatalog => ({
    ...catalog,
    widgets: catalog.widgets.map(widget =>
        widget.code === saved.code ? saved : widget,
    ),
});
