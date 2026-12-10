import type {
    PortalViewIndicator,
    PortalViewTagOption,
} from '@/modules/feature/portal-view';
import { createIndicatorLabeler, eventLabelKey } from '@/modules/shared/lib/indicator-labels';
import { kpiTagColumnCode } from '@/modules/shared/lib/kpi-breakdown-codes.util';
import { BREAKDOWNS_TEXT } from '../consts/report-settings-breakdowns.texts';
import { freeTags, tagColumnsToSave } from './report-settings-breakdowns';
import type { ReportSettingsIndicatorsForm } from './report-settings-indicators';

/**
 * Строки карточек «Подколонки по признакам» и «Разрез по типу клиента» из
 * формы и справочников портала. Названия показателей — свои из формы
 * (действуют сразу, до сохранения), иначе из каталога. Коды наружу не
 * выводятся: нет названия — «… без названия».
 */

/** Отметка «есть подколонка / разрез» у показателя. */
export interface BreakdownChoiceView {
    code: string;
    name: string;
    selected: boolean;
}

export interface TagOptionView {
    value: string;
    label: string;
}

/** Строка признака: выбор признака и показатели с подколонкой. */
export interface TagColumnRowView {
    tag: string;
    title: string;
    /** Варианты выбора: свой признак и ещё не выбранные в других строках. */
    tagOptions: TagOptionView[];
    indicators: BreakdownChoiceView[];
}

/** Справочники формы для подколонок. */
export interface BreakdownsCatalog {
    indicators: readonly PortalViewIndicator[];
    tags: readonly PortalViewTagOption[];
    breakdownBases: readonly string[];
}

/** Название признака по коду; признака нет у портала — без кода. */
export const tagTitleOf = (tags: readonly PortalViewTagOption[], code: string): string =>
    tags.find(tag => tag.code === code)?.title ?? BREAKDOWNS_TEXT.unnamedTag;

/** Названия показателей событий по коду: своё из формы, иначе из каталога. */
const indicatorNamer = (
    form: ReportSettingsIndicatorsForm,
    indicators: readonly PortalViewIndicator[],
): ((code: string) => string) => {
    const labelOf = createIndicatorLabeler(form.labels);
    const names = new Map(indicators.map(indicator => [indicator.key, indicator.name]));
    return code => {
        const key = eventLabelKey(code);
        return labelOf(key, names.get(key) ?? BREAKDOWNS_TEXT.unnamedIndicator);
    };
};

/** Коды базовых колонок и выбранные вне их (устарело — показать, чтобы снять). */
const withSelected = (bases: readonly string[], selected: readonly string[]): string[] => [
    ...bases,
    ...selected.filter(code => !bases.includes(code)),
];

const choices = (
    codes: readonly string[],
    selected: readonly string[],
    nameOf: (code: string) => string,
): BreakdownChoiceView[] =>
    codes.map(code => ({ code, name: nameOf(code), selected: selected.includes(code) }));

/** Строки признаков в порядке формы. */
export const tagColumnRowViews = (
    form: ReportSettingsIndicatorsForm,
    catalog: BreakdownsCatalog,
): TagColumnRowView[] => {
    const nameOf = indicatorNamer(form, catalog.indicators);
    const free = freeTags(form, catalog.tags);
    return form.tagColumns.map(column => {
        const title = tagTitleOf(catalog.tags, column.tag);
        return {
            tag: column.tag,
            title,
            tagOptions: [
                { value: column.tag, label: title },
                ...free.map(tag => ({ value: tag.code, label: tag.title })),
            ],
            indicators: choices(
                withSelected(catalog.breakdownBases, column.indicators),
                column.indicators,
                nameOf,
            ),
        };
    });
};

/**
 * Что можно разрезать по типу клиента: показатели, затем подколонки
 * признаков из формы («<показатель> в т. ч. <признак>»), затем выбранное
 * раньше, чего в форме уже нет.
 */
export const clientTypeSplitViews = (
    form: ReportSettingsIndicatorsForm,
    catalog: BreakdownsCatalog,
): BreakdownChoiceView[] => {
    const nameOf = indicatorNamer(form, catalog.indicators);
    const names = new Map(catalog.breakdownBases.map(code => [code, nameOf(code)]));
    tagColumnsToSave(form.tagColumns).forEach(column => {
        const title = tagTitleOf(catalog.tags, column.tag);
        column.indicators.forEach(base =>
            names.set(kpiTagColumnCode(base, column.tag), BREAKDOWNS_TEXT.tagSubcolumn(nameOf(base), title)),
        );
    });
    const codes = withSelected([...names.keys()], form.clientTypeSplit);
    return choices(codes, form.clientTypeSplit, code => names.get(code) ?? nameOf(code));
};
