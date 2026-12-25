import {
    APP_WIDGETS_TEXT as TEXT,
    WIDGET_FIELD_ERROR,
    WIDGET_FIELD_LABEL,
    WIDGET_NEXT_STEPS,
} from '../../consts/app-widgets.const';
import {
    WIDGET_FIELDS,
    type AppWidget,
    type UpdateWidgetPayload,
    type WidgetDraft,
    type WidgetField,
    type WidgetFieldErrors,
    type WidgetFieldValues,
} from '../../model';

/** Что показать в полях: ввод человека, а где его нет — действующее. */
export const widgetValues = (
    widget: AppWidget,
    draft: WidgetDraft,
): WidgetFieldValues => ({
    title: draft.title ?? widget.title.value,
    frontUrl: draft.frontUrl ?? widget.frontUrl.value,
    places: draft.places ?? widget.places.value,
});

/** Один и тот же набор мест; порядок не важен. */
export const samePlaces = (
    left: readonly string[],
    right: readonly string[],
): boolean =>
    left.length === right.length && left.every(code => right.includes(code));

/** Тело запроса: только то, что отличается от действующего. */
export const savePayload = (
    widget: AppWidget,
    draft: WidgetDraft,
): UpdateWidgetPayload => {
    const values = widgetValues(widget, draft);
    const title = values.title.trim();
    const frontUrl = values.frontUrl.trim();
    return {
        ...(title === widget.title.value ? {} : { title }),
        ...(frontUrl === widget.frontUrl.value ? {} : { frontUrl }),
        ...(samePlaces(values.places, widget.places.value)
            ? {}
            : { places: [...values.places] }),
    };
};

/** Какие поля уходят в запросе. */
export const payloadFields = (payload: UpdateWidgetPayload): WidgetField[] =>
    WIDGET_FIELDS.filter(field => payload[field] !== undefined);

/** Незаполненные поля; всё заполнено — пустой объект. */
export const fieldErrors = (values: WidgetFieldValues): WidgetFieldErrors => {
    const errors: WidgetFieldErrors = {};
    if (!values.title.trim()) errors.title = WIDGET_FIELD_ERROR.title;
    if (!values.frontUrl.trim()) errors.frontUrl = WIDGET_FIELD_ERROR.frontUrl;
    if (values.places.length === 0) errors.places = WIDGET_FIELD_ERROR.places;
    return errors;
};

/** Поля, заданные в админке, — только их и можно вернуть по умолчанию. */
export const adminFields = (widget: AppWidget): WidgetField[] =>
    WIDGET_FIELDS.filter(field => widget[field].source === 'admin');

/** Тело «Вернуть по умолчанию»: `null` во все поля, заданные в админке. */
export const resetPayload = (widget: AppWidget): UpdateWidgetPayload => {
    const payload: UpdateWidgetPayload = {};
    adminFields(widget).forEach(field => {
        payload[field] = null;
    });
    return payload;
};

/** Вопрос перед возвратом: какие поля вернутся и к каким значениям. */
export const resetQuestion = (
    widget: AppWidget,
    placeName: (code: string) => string,
): string => {
    const defaults: Record<WidgetField, string> = {
        title: widget.title.defaultValue,
        frontUrl: widget.frontUrl.defaultValue,
        places: widget.places.defaultValue.map(placeName).join(', '),
    };
    const lines = adminFields(widget).map(field =>
        TEXT.resetField(WIDGET_FIELD_LABEL[field], defaults[field]),
    );
    return `${TEXT.resetIntro} ${lines.join('; ')}`;
};

/** Ввод без сохранённых полей: дальше они берутся из свежих данных. */
export const withoutFields = (
    draft: WidgetDraft,
    fields: readonly WidgetField[],
): WidgetDraft => {
    const rest = { ...draft };
    fields.forEach(field => {
        delete rest[field];
    });
    return rest;
};

/** Что сделать после сохранения этих полей. */
export const nextSteps = (fields: readonly WidgetField[]): string[] =>
    WIDGET_NEXT_STEPS.filter(step => fields.includes(step.field)).map(
        step => step.text,
    );
