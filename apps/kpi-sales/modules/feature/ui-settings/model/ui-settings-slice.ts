import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { DigestMetricCode } from '@/modules/entities/digest/lib/digest-catalog';
import { sanitizeExtraBadges } from '../lib/ui-settings-calls-list';
import { sanitizeDigestHiddenColumns } from '../lib/ui-settings-digest';
import {
    sanitizeReportTableView,
    withColumnFilled,
    withColumnIcon,
    withGroups,
    withHeaderMode,
    withPortalTableView,
} from '../lib/ui-settings-report-table';
import {
    REPORT_TABLE_PERSONAL_DEFAULTS,
    type ReportColumnIconCode,
    type ReportTableHeaderMode,
    type ReportTablePersonalSettings,
} from '@/modules/feature/report-table-view/consts/report-table-view.consts';

export interface UiSettingsState {
    /**
     * Гидратация настроек прошла (localStorage/бэк применены) —
     * до этого автосохранение запрещено, иначе дефолты затрут блоб.
     */
    hydrated: boolean;
    /** Счётчик изменений не-Redux хранилищ (блоки, выборы графиков). */
    touchCount: number;
    /** «Разборы звонков»: бейджи и пункты методики, добавленные в панель (id). */
    callsListExtraBadges: string[];
    /** «Дайджест»: скрытые колонки таблицы «По сотрудникам». */
    digestHiddenColumns: DigestMetricCode[];
    /**
     * Таблицы отчёта: вид шапки и группы колонок (null — как у портала),
     * свои иконки и подсвеченные колонки.
     */
    reportTable: ReportTablePersonalSettings;
}

const initialState: UiSettingsState = {
    hydrated: false,
    touchCount: 0,
    callsListExtraBadges: [],
    digestHiddenColumns: [],
    reportTable: REPORT_TABLE_PERSONAL_DEFAULTS,
};

const uiSettingsSlice = createSlice({
    name: 'uiSettings',
    initialState,
    reducers: {
        setHydrated: (state: UiSettingsState) => {
            state.hydrated = true;
        },
        /** Сигнал «локальная настройка изменилась» → триггер автосейва. */
        touched: (state: UiSettingsState, _action: PayloadAction<void>) => {
            state.touchCount += 1;
        },
        /** Пользователь изменил добавленные бейджи «Разборов звонков» → автосейв. */
        setCallsListExtraBadges: (
            state: UiSettingsState,
            action: PayloadAction<string[]>,
        ) => {
            state.callsListExtraBadges = sanitizeExtraBadges(action.payload);
        },
        /** Гидратация из ui-settings blob (без автосейва; значения могли протухнуть). */
        hydrateCallsListSettings: (
            state: UiSettingsState,
            action: PayloadAction<{ extraBadges?: unknown }>,
        ) => {
            state.callsListExtraBadges = sanitizeExtraBadges(
                action.payload.extraBadges,
            );
        },
        /** Пользователь скрыл/показал колонки таблицы дайджеста → автосейв. */
        setDigestHiddenColumns: (
            state: UiSettingsState,
            action: PayloadAction<DigestMetricCode[]>,
        ) => {
            state.digestHiddenColumns = sanitizeDigestHiddenColumns(action.payload);
        },
        /** Гидратация настроек дайджеста из блоба (без автосейва; значения могли протухнуть). */
        hydrateDigestSettings: (
            state: UiSettingsState,
            action: PayloadAction<{ hiddenColumns?: unknown }>,
        ) => {
            state.digestHiddenColumns = sanitizeDigestHiddenColumns(
                action.payload.hiddenColumns,
            );
        },
        /** Пользователь выбрал вид шапки таблиц отчёта → автосейв. */
        setReportTableHeaderMode: (
            state: UiSettingsState,
            action: PayloadAction<ReportTableHeaderMode>,
        ) => {
            state.reportTable = withHeaderMode(state.reportTable, action.payload);
        },
        /** Пользователь включил или выключил группы колонок → автосейв. */
        setReportTableGroups: (
            state: UiSettingsState,
            action: PayloadAction<boolean>,
        ) => {
            state.reportTable = withGroups(state.reportTable, action.payload);
        },
        /** «Как у портала»: шапка и группы — снова вид портала → автосейв. */
        resetReportTableToPortal: (state: UiSettingsState) => {
            state.reportTable = withPortalTableView(state.reportTable);
        },
        /** Своя иконка колонки (null — по типу показателя) → автосейв. */
        setReportColumnIcon: (
            state: UiSettingsState,
            action: PayloadAction<{ key: string; icon: ReportColumnIconCode | null }>,
        ) => {
            state.reportTable = withColumnIcon(
                state.reportTable,
                action.payload.key,
                action.payload.icon,
            );
        },
        /** Колонку подсветили или убрали подсветку → автосейв. */
        setReportColumnFilled: (
            state: UiSettingsState,
            action: PayloadAction<{ key: string; filled: boolean }>,
        ) => {
            state.reportTable = withColumnFilled(
                state.reportTable,
                action.payload.key,
                action.payload.filled,
            );
        },
        /** Гидратация вида таблиц из блоба (без автосейва; значения могли протухнуть). */
        hydrateReportTableSettings: (
            state: UiSettingsState,
            action: PayloadAction<unknown>,
        ) => {
            state.reportTable = sanitizeReportTableView(action.payload);
        },
    },
});

export const uiSettingsReducer = uiSettingsSlice.reducer;
export const uiSettingsActions = uiSettingsSlice.actions;
