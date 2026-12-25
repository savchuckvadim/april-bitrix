/** Поля карточки виджета, которые можно менять. */
export const WIDGET_FIELDS = ['title', 'frontUrl', 'places'] as const;
export type WidgetField = (typeof WIDGET_FIELDS)[number];

export interface WidgetFieldValues {
    title: string;
    frontUrl: string;
    places: readonly string[];
}

/** Несохранённый ввод: только поля, которые человек трогал. */
export type WidgetDraft = Partial<WidgetFieldValues>;

export type WidgetFieldErrors = Partial<Record<WidgetField, string>>;
