import type { RTableAction } from '@workspace/april-ui';
import {
    REPORT_TABLE_HEADER_MODE,
    type ReportColumnIconCode,
    type ReportTableViewSettings,
} from '../consts/report-table-view.consts';
import {
    reportColumnKey,
    reportColumnShortLabel,
    reportColumnView,
} from './report-column-spec.util';

/**
 * Что показать в шапке колонки: видимый текст, полное название для
 * экранного диктора и иконка (null — текстом).
 */
export interface ReportColumnHeaderContent {
    /** Видимый текст: короткое название (или своё название портала). */
    label: string;
    /** Полное название колонки — для диктора. */
    fullName: string;
    icon: ReportColumnIconCode | null;
    /** Рядом с иконкой — и текст (бакеты длительности звонков). */
    withText: boolean;
}

/** Ключи колонок, у которых портал задал своё название. */
export type CustomLabelKeys = ReadonlySet<string>;

export const NO_CUSTOM_LABELS: CustomLabelKeys = new Set<string>();

/**
 * Шапка колонки по личным настройкам: при «Полных названиях» — null
 * (шапка как раньше); «Короткие» — короткое название; «Иконки» — своя
 * иконка колонки, иначе по типу показателя; иконки нет (неизвестная
 * колонка) — текстом. У колонки со своим названием портала видимый текст
 * — это название: короткое по коду его бы спрятало.
 */
export const reportColumnHeaderContent = (
    action: Pick<RTableAction, 'code' | 'name'>,
    settings: ReportTableViewSettings,
    customKeys: CustomLabelKeys = NO_CUSTOM_LABELS,
): ReportColumnHeaderContent | null => {
    if (settings.headerMode === REPORT_TABLE_HEADER_MODE.full) return null;
    const key = action.code === undefined ? null : reportColumnKey(action.code);
    const custom = key !== null && customKeys.has(key);
    const label = custom ? action.name : reportColumnShortLabel(action);
    const base = { label, fullName: action.name };
    if (settings.headerMode !== REPORT_TABLE_HEADER_MODE.icons) {
        return { ...base, icon: null, withText: false };
    }
    const view = reportColumnView(action.code);
    const own = key === null ? undefined : settings.icons[key];
    return {
        ...base,
        icon: own ?? view.icon,
        withText: view.iconWithText,
    };
};
