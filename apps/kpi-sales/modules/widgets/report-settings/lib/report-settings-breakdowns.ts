// Только типы фичи: утилита чистая, UI и стор фичи ей не нужны.
import type {
    PortalViewSaveBody,
    PortalViewSettings,
    PortalViewTagColumn,
    PortalViewTagOption,
} from '@/modules/feature/portal-view';
import {
    kpiClientTypeBuckets,
    kpiClientTypeColumnCode,
    kpiTagColumnCode,
} from '@/modules/shared/lib/kpi-breakdown-codes.util';
import { sameSet } from './report-settings-compare';
import {
    tagIndicatorsChanges,
    tagIndicatorsFormFromView,
    type ReportSettingsTagIndicatorsForm,
} from './report-settings-tag-indicators';

/**
 * Часть формы «Показатели» про состав колонок таблицы событий:
 * «Просрочено (задачи)», подколонки «в т. ч. <признак>» и разрез по типу
 * клиента. Повторяет модель бэка: `tagColumns` — признак и коды
 * показателей с подколонкой, `clientTypeSplit` — коды показателей или
 * подколонок признака с разрезом. В форме признак может временно стоять без
 * показателей (только что добавлен) — такой не сохраняется.
 */
export interface ReportSettingsBreakdownsForm extends ReportSettingsTagIndicatorsForm {
    tasksOverdueEnabled: boolean;
    tagColumns: PortalViewTagColumn[];
    clientTypeSplit: string[];
    /** «ИП, физлица и адвокаты — коммерция»: подколонки «бюджет / коммерсы / тип не задан». */
    clientTypeCommerceMerge: boolean;
}

const copyColumns = (columns: readonly PortalViewTagColumn[]): PortalViewTagColumn[] =>
    columns.map(({ tag, indicators }) => ({ tag, indicators: [...indicators] }));

/** Часть формы из сохранённых настроек (копии — стор не мутируется). */
export const breakdownsFormFromView = (
    view: PortalViewSettings,
): ReportSettingsBreakdownsForm => ({
    tasksOverdueEnabled: view.tasksOverdueEnabled,
    tagColumns: copyColumns(view.tagColumns),
    clientTypeSplit: [...view.clientTypeSplit],
    clientTypeCommerceMerge: view.clientTypeCommerceMerge === true,
    ...tagIndicatorsFormFromView(view),
});

export const setTasksOverdueEnabled = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    tasksOverdueEnabled: boolean,
): F => ({ ...form, tasksOverdueEnabled });

/** «ИП, физлица и адвокаты — коммерция»: включить или выключить. */
export const setClientTypeCommerceMerge = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    clientTypeCommerceMerge: boolean,
): F => ({ ...form, clientTypeCommerceMerge });

/** Признаки, которые ещё можно добавить: есть у портала и не выбраны в форме. */
export const freeTags = (
    form: ReportSettingsBreakdownsForm,
    tags: readonly PortalViewTagOption[],
): PortalViewTagOption[] => {
    const used = new Set(form.tagColumns.map(column => column.tag));
    return tags.filter(tag => !used.has(tag.code));
};

/** Коды подколонок признака в форме (`<база>__tag__<признак>`). */
const tagSubcolumnCodes = (column: PortalViewTagColumn): string[] =>
    column.indicators.map(base => kpiTagColumnCode(base, column.tag));

/** Разрез без кодов подколонок, которых больше нет в форме. */
const withoutSplit = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    removed: readonly string[],
): F => ({
    ...form,
    clientTypeSplit: form.clientTypeSplit.filter(code => !removed.includes(code)),
});

/** Добавить признак: первый свободный, пока без показателей. Свободных нет — как было. */
export const addTagColumn = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    tags: readonly PortalViewTagOption[],
): F => {
    const [next] = freeTags(form, tags);
    return next === undefined
        ? form
        : { ...form, tagColumns: [...form.tagColumns, { tag: next.code, indicators: [] }] };
};

/** Убрать признак: его подколонки уходят и из разреза по типу клиента. */
export const removeTagColumn = <F extends ReportSettingsBreakdownsForm>(form: F, tag: string): F => {
    const column = form.tagColumns.find(item => item.tag === tag);
    if (column === undefined) return form;
    return withoutSplit(
        { ...form, tagColumns: form.tagColumns.filter(item => item.tag !== tag) },
        tagSubcolumnCodes(column),
    );
};

/**
 * Сменить признак у строки: показатели остаются, подколонки прежнего
 * признака уходят из разреза (у новых подколонок другие коды). Признак уже
 * выбран в другой строке — как было.
 */
export const changeTagColumnTag = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    from: string,
    to: string,
): F => {
    const column = form.tagColumns.find(item => item.tag === from);
    if (column === undefined || from === to) return form;
    if (form.tagColumns.some(item => item.tag === to)) return form;
    return withoutSplit(
        {
            ...form,
            tagColumns: form.tagColumns.map(item =>
                item.tag === from ? { ...item, tag: to } : item,
            ),
        },
        tagSubcolumnCodes(column),
    );
};

/** Подколонка признака у показателя: включить или убрать (тогда и из разреза). */
export const setTagIndicator = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    tag: string,
    base: string,
    on: boolean,
): F => {
    const tagColumns = form.tagColumns.map(column => {
        if (column.tag !== tag) return column;
        const rest = column.indicators.filter(code => code !== base);
        return { ...column, indicators: on ? [...rest, base] : rest };
    });
    const next = { ...form, tagColumns };
    return on ? next : withoutSplit(next, [kpiTagColumnCode(base, tag)]);
};

/** Разрез по типу клиента у показателя или подколонки признака. */
export const setClientTypeSplit = <F extends ReportSettingsBreakdownsForm>(
    form: F,
    code: string,
    on: boolean,
): F => {
    const rest = form.clientTypeSplit.filter(item => item !== code);
    return { ...form, clientTypeSplit: on ? [...rest, code] : rest };
};

/** Подколонки признаков к сохранению: признак без показателей не хранится. */
export const tagColumnsToSave = (
    columns: readonly PortalViewTagColumn[],
): PortalViewTagColumn[] => copyColumns(columns.filter(column => column.indicators.length > 0));

/** Одинаковые наборы подколонок: порядок признаков и показателей не важен. */
export const sameTagColumns = (
    a: readonly PortalViewTagColumn[],
    b: readonly PortalViewTagColumn[],
): boolean => {
    const left = tagColumnsToSave(a);
    const right = new Map(tagColumnsToSave(b).map(column => [column.tag, column.indicators]));
    return (
        left.length === right.size &&
        left.every(column => {
            const other = right.get(column.tag);
            return other !== undefined && sameSet(column.indicators, other);
        })
    );
};

/**
 * Коды всех подколонок, которые даст форма: подколонки признаков и их
 * разрезы, разрезы показателей. По ним решается, какие свои названия
 * подколонок можно сохранять.
 */
export const breakdownColumnCodes = (form: ReportSettingsBreakdownsForm): Set<string> => {
    const codes = new Set(tagColumnsToSave(form.tagColumns).flatMap(tagSubcolumnCodes));
    const buckets = kpiClientTypeBuckets(form.clientTypeCommerceMerge);
    form.clientTypeSplit.forEach(code =>
        buckets.forEach(bucket => codes.add(kpiClientTypeColumnCode(code, bucket))),
    );
    return codes;
};

/** Изменения состава колонок для тела сохранения — только отличающееся. */
export const breakdownsChanges = (
    view: PortalViewSettings,
    form: ReportSettingsBreakdownsForm,
): PortalViewSaveBody => {
    const body: PortalViewSaveBody = {};
    if (view.tasksOverdueEnabled !== form.tasksOverdueEnabled) {
        body.tasksOverdueEnabled = form.tasksOverdueEnabled;
    }
    if (!sameTagColumns(view.tagColumns, form.tagColumns)) {
        body.tagColumns = tagColumnsToSave(form.tagColumns);
    }
    if (!sameSet(view.clientTypeSplit, form.clientTypeSplit)) {
        body.clientTypeSplit = [...form.clientTypeSplit];
    }
    if ((view.clientTypeCommerceMerge === true) !== form.clientTypeCommerceMerge) {
        body.clientTypeCommerceMerge = form.clientTypeCommerceMerge;
    }
    return { ...body, ...tagIndicatorsChanges(view, form) };
};
