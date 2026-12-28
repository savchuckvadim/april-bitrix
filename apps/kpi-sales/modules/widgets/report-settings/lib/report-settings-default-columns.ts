/**
 * Карточка «Колонки по умолчанию» формы настроек: какие колонки таблицы
 * событий видят сотрудники, которые не выбирали их сами. Пустой список —
 * «все колонки», поэтому полный набор тоже хранится пустым: новый показатель
 * появится у сотрудников сам. Чистые функции.
 */
// Только типы фичи: утилита чистая.
import type {
    PortalViewIndicator,
    PortalViewSaveBody,
    PortalViewSettings,
} from '@/modules/feature/portal-view';
import {
    createIndicatorLabeler,
    eventCodeOfLabelKey,
} from '@/modules/shared/lib/indicator-labels';
import { sameSet } from './report-settings-compare';

/** Часть формы настроек: колонки портала по умолчанию (пусто — все). */
export interface ReportSettingsDefaultColumnsForm {
    defaultColumns: string[];
}

/** Строка колонки: переключатель и название. */
export interface DefaultColumnRowView {
    code: string;
    /** Своё название из формы, иначе исходное. */
    name: string;
    shown: boolean;
    /** Последняя видимая: выключить нельзя, пустой набор значит «все». */
    locked: boolean;
}

type ColumnsFields = Pick<PortalViewSettings, 'defaultColumns'>;

export const defaultColumnsFormFromView = (
    view: ColumnsFields,
): ReportSettingsDefaultColumnsForm => ({
    defaultColumns: [...view.defaultColumns],
});

/** Коды колонок таблицы событий из каталога портала — в порядке отчёта. */
export const eventColumnCodes = (
    indicators: readonly PortalViewIndicator[],
): string[] =>
    indicators.flatMap(({ group, key }) => {
        const code = group === 'events' ? eventCodeOfLabelKey(key) : null;
        return code === null ? [] : [code];
    });

const shownCodes = (
    form: ReportSettingsDefaultColumnsForm,
    all: readonly string[],
): string[] =>
    form.defaultColumns.length
        ? all.filter(code => form.defaultColumns.includes(code))
        : [...all];

/** Строки карточки; последняя видимая колонка заблокирована. */
export const defaultColumnRows = (
    indicators: readonly PortalViewIndicator[],
    form: ReportSettingsDefaultColumnsForm & {
        labels: Readonly<Record<string, string>>;
    },
): DefaultColumnRowView[] => {
    const labelOf = createIndicatorLabeler(form.labels);
    const shown = new Set(shownCodes(form, eventColumnCodes(indicators)));
    return indicators.flatMap(({ group, key, name }) => {
        const code = group === 'events' ? eventCodeOfLabelKey(key) : null;
        if (code === null) return [];
        const isShown = shown.has(code);
        return [
            {
                code,
                name: labelOf(key, name),
                shown: isShown,
                locked: isShown && shown.size === 1,
            },
        ];
    });
};

/**
 * Показать или скрыть колонку. Первое изменение «всех» начинается с полного
 * списка; снова отмечены все — список пуст («все колонки»). Колонки
 * показателей, которые сейчас выключены на портале, в списке остаются.
 * Последнюю видимую скрыть нельзя.
 */
export const setDefaultColumnShown = <F extends ReportSettingsDefaultColumnsForm>(
    form: F,
    all: readonly string[],
    code: string,
    shown: boolean,
): F => {
    const current = form.defaultColumns.length ? form.defaultColumns : [...all];
    const rest = current.filter(item => item !== code);
    const next = shown ? [...rest, code] : rest;
    if (!all.some(item => next.includes(item))) return form;
    const isAll = all.every(item => next.includes(item));
    return { ...form, defaultColumns: isAll ? [] : next };
};

/** «Показать все»: пустой список колонок. */
export const showAllDefaultColumns = <F extends ReportSettingsDefaultColumnsForm>(
    form: F,
): F => ({ ...form, defaultColumns: [] });

/** Изменённый набор колонок для сохранения; не менялся — пусто. */
export const defaultColumnsChanges = (
    view: ColumnsFields,
    form: ReportSettingsDefaultColumnsForm,
): Pick<PortalViewSaveBody, 'defaultColumns'> =>
    sameSet(view.defaultColumns, form.defaultColumns)
        ? {}
        : { defaultColumns: [...form.defaultColumns] };
