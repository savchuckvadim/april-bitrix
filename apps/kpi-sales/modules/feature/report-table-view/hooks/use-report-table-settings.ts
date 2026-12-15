'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectReportTableView } from '@/modules/feature/ui-settings/model/ui-settings.selectors';
import { uiSettingsActions } from '@/modules/feature/ui-settings/model/ui-settings-slice';
import type {
    ReportColumnIconCode,
    ReportTableHeaderMode,
} from '../consts/report-table-view.consts';

/**
 * Личные настройки вида таблиц отчёта: чтение и запись. Хранятся в
 * настройках пользователя (уходят на бэк вместе с остальными UI-настройками
 * и сохраняются сразу), поэтому одинаковы во всех браузерах и не видны
 * другим сотрудникам.
 */
export const useReportTableSettings = () => {
    const dispatch = useAppDispatch();
    const settings = useAppSelector(selectReportTableView);

    const setHeaderMode = useCallback(
        (mode: ReportTableHeaderMode) => {
            dispatch(uiSettingsActions.setReportTableHeaderMode(mode));
        },
        [dispatch],
    );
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

    return { settings, setHeaderMode, setColumnIcon, setColumnFilled };
};
