/**
 * Раздел «Вид таблиц портала» формы настроек: группы колонок и шапка по
 * умолчанию из ответа portal-view, правка формы и тело сохранения — только
 * изменённые поля. Старый сервер полей не знает — в форме значения по
 * умолчанию, в сохранение ничего не уходит. Чистые функции.
 */
// Только типы фичи: утилита чистая.
import type {
    PortalViewSaveBody,
    PortalViewSettings,
} from '@/modules/feature/portal-view';
// Прямые пути к константам фичи: утилита чистая, хуки и стор ей не нужны.
import type {
    ReportTableHeaderMode,
    ReportTablePortalDefaults,
} from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import { REPORT_TABLE_HEADER_MODE_LABELS } from '@/modules/feature/report-table-view/consts/report-table-view.texts';
import { TABLE_VIEW_TEXT as T } from '../consts/report-settings-table-view.texts';

/** Часть формы настроек: вид таблиц портала по умолчанию. */
export interface ReportSettingsTableViewForm {
    tableGroups: boolean;
    tableHeaderMode: ReportTableHeaderMode;
}

type TableViewFields = Pick<PortalViewSettings, 'tableGroups' | 'tableHeaderMode'>;

export const tableViewFormFromView = (
    view: TableViewFields,
): ReportSettingsTableViewForm => ({
    tableGroups: view.tableGroups,
    tableHeaderMode: view.tableHeaderMode,
});

export const setTableGroups = <F extends ReportSettingsTableViewForm>(
    form: F,
    tableGroups: boolean,
): F => ({ ...form, tableGroups });

export const setTableHeaderMode = <F extends ReportSettingsTableViewForm>(
    form: F,
    tableHeaderMode: ReportTableHeaderMode,
): F => ({ ...form, tableHeaderMode });

/**
 * Изменённые поля вида таблиц для сохранения: сервер меняет только
 * переданные (и пускает их только от суперпользователя). Ничего не
 * менялось — пусто, поэтому руководитель группы сохраняет остальное как
 * раньше.
 */
export const tableViewChanges = (
    view: TableViewFields,
    form: ReportSettingsTableViewForm,
): Pick<PortalViewSaveBody, 'tableGroups' | 'tableHeaderMode'> => ({
    ...(view.tableGroups === form.tableGroups
        ? {}
        : { tableGroups: form.tableGroups }),
    ...(view.tableHeaderMode === form.tableHeaderMode
        ? {}
        : { tableHeaderMode: form.tableHeaderMode }),
});

/** Вид таблиц словами: «Полные названия, без групп колонок». */
export const tableViewSummary = ({
    headerMode,
    groups,
}: ReportTablePortalDefaults): string =>
    `${REPORT_TABLE_HEADER_MODE_LABELS[headerMode]}, ${
        groups ? T.summaryGroupsOn : T.summaryGroupsOff
    }`;
