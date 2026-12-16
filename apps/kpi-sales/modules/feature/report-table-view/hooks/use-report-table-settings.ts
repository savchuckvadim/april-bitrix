'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectReportTablePersonal } from '@/modules/feature/ui-settings/model/ui-settings.selectors';
import { selectPortalTableDefaults } from '@/modules/feature/portal-view/model/portal-view.selectors';
import { uiSettingsActions } from '@/modules/feature/ui-settings/model/ui-settings-slice';
import type {
    ReportColumnIconCode,
    ReportTableHeaderMode,
} from '../consts/report-table-view.consts';
import { hasPersonalTableView } from '../lib/report-table-view-resolve.util';
import { selectReportTableView } from '../model/report-table-view.selectors';

/**
 * Личные настройки вида таблиц отчёта: чтение и запись. Хранятся в
 * настройках пользователя (уходят на бэк вместе с остальными UI-настройками
 * и сохраняются сразу), поэтому одинаковы во всех браузерах и не видны
 * другим сотрудникам. settings — действующий вид (личный выбор поверх вида
 * портала), portal — вид портала по умолчанию, ownView — сотрудник выбрал
 * свою шапку или группы (есть что вернуть «как у портала»).
 */
export const useReportTableSettings = () => {
    const dispatch = useAppDispatch();
    const settings = useAppSelector(selectReportTableView);
    const portal = useAppSelector(selectPortalTableDefaults);
    const ownView = hasPersonalTableView(
        useAppSelector(selectReportTablePersonal),
    );

    const setHeaderMode = useCallback(
        (mode: ReportTableHeaderMode) => {
            dispatch(uiSettingsActions.setReportTableHeaderMode(mode));
        },
        [dispatch],
    );
    const setGroups = useCallback(
        (groups: boolean) => {
            dispatch(uiSettingsActions.setReportTableGroups(groups));
        },
        [dispatch],
    );
    const resetToPortal = useCallback(() => {
        dispatch(uiSettingsActions.resetReportTableToPortal());
    }, [dispatch]);
    const setColumnIcon = useCallback(
        (key: string, icon: ReportColumnIconCode | null) => {
            dispatch(uiSettingsActions.setReportColumnIcon({ key, icon }));
        },
        [dispatch],
    );
    const setColumnFilled = useCallback(
        (key: string, filled: boolean) => {
            dispatch(uiSettingsActions.setReportColumnFilled({ key, filled }));
        },
        [dispatch],
    );

    return {
        settings,
        portal,
        ownView,
        setHeaderMode,
        setGroups,
        resetToPortal,
        setColumnIcon,
        setColumnFilled,
    };
};
