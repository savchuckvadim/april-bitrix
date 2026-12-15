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

/** Что показать в шапке колонки: короткое название и иконка (null — текстом). */
export interface ReportColumnHeaderContent {
    label: string;
    icon: ReportColumnIconCode | null;
}

/**
 * Шапка колонки по личным настройкам: при «Полных названиях» — null
 * (шапка как раньше); «Короткие» — короткое название; «Иконки» — своя
 * иконка колонки, иначе по типу показателя; иконки нет (неизвестная
 * колонка) — короткое название текстом.
 */
export const reportColumnHeaderContent = (
    action: Pick<RTableAction, 'code' | 'name'>,
    settings: ReportTableViewSettings,
): ReportColumnHeaderContent | null => {
    if (settings.headerMode === REPORT_TABLE_HEADER_MODE.full) return null;
    const label = reportColumnShortLabel(action);
    if (settings.headerMode !== REPORT_TABLE_HEADER_MODE.icons)
        return { label, icon: null };
    const own =
        action.code === undefined
            ? undefined
            : settings.icons[reportColumnKey(action.code)];
    return { label, icon: own ?? reportColumnView(action.code).icon };
};
