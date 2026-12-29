import {
    placeOption,
    placeTitle,
} from '@/modules/entities/app-widgets/lib/view/places.view';
import { widgetGroups } from '@/modules/entities/app-widgets/lib/view/widget-catalog.view';
import type { WidgetCatalog } from '@/modules/entities/app-widgets/model';
import { PORTAL_WIDGETS_TEXT as TEXT } from '../../consts/portal-widgets.const';

export interface WidgetChoice {
    code: string;
    title: string;
    /** Где встанет — словами, через запятую. */
    places: string;
}

export interface WidgetChoiceGroup {
    title: string;
    widgets: WidgetChoice[];
}

/** Виджеты для выбора: по отделам, с действующими названиями и местами. */
export const widgetChoices = (catalog: WidgetCatalog): WidgetChoiceGroup[] =>
    widgetGroups(catalog.widgets).map(group => ({
        title: group.title,
        widgets: group.widgets.map(widget => ({
            code: widget.code,
            title: widget.title.value,
            places:
                widget.places.value
                    .map(code => placeTitle(placeOption(catalog, code)))
                    .join(', ') || TEXT.noPlaces,
        })),
    }));

/**
 * Отметить или снять виджет. Порядок — как в справочнике; коды, которых в
 * нём нет, остаются на месте: их мог поставить другой выпуск бэка.
 */
export const toggleWidget = (
    groups: readonly WidgetChoiceGroup[],
    current: readonly string[],
    code: string,
    picked: boolean,
): string[] => {
    const next = new Set(current);
    if (picked) next.add(code);
    else next.delete(code);
    const known = groups.flatMap(group => group.widgets.map(item => item.code));
    return [
        ...known.filter(item => next.has(item)),
        ...[...next].filter(item => !known.includes(item)),
    ];
};

export interface WidgetsChange {
    added: string[];
    removed: string[];
}

/** Что изменится против сохранённого списка. */
export const widgetsChange = (
    saved: readonly string[],
    next: readonly string[],
): WidgetsChange => ({
    added: next.filter(code => !saved.includes(code)),
    removed: saved.filter(code => !next.includes(code)),
});

export const hasChange = ({ added, removed }: WidgetsChange): boolean =>
    added.length > 0 || removed.length > 0;

/** Вопрос перед применением: что появится и что исчезнет у сотрудников. */
export const changeQuestion = (
    { added, removed }: WidgetsChange,
    groups: readonly WidgetChoiceGroup[],
): string => {
    const names = (codes: readonly string[]): string =>
        codes
            .map(
                code =>
                    groups
                        .flatMap(group => group.widgets)
                        .find(widget => widget.code === code)?.title ?? code,
            )
            .map(title => `«${title}»`)
            .join(', ');
    return [
        added.length > 0 ? TEXT.confirmAdded(names(added)) : '',
        removed.length > 0 ? TEXT.confirmRemoved(names(removed)) : '',
    ]
        .filter(Boolean)
        .join(' ');
};
