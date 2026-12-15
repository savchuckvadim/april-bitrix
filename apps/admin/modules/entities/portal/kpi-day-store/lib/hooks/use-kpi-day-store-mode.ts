'use client';

import { useCallback } from 'react';
import {
    PORTAL_APP_CODE,
    usePortalAppSettings,
    useSavePortalAppSettings,
} from '../../../app-settings';
import { KPI_DAY_STORE_MODE_SETTING } from '../../consts/kpi-day-store.const';
import type { KpiDayStoreMode } from '../../model';
import { resolveKpiDayStoreMode } from '../kpi-day-store-view';

const KPI_SALES = PORTAL_APP_CODE['kpi-sales'];

/**
 * Режим хранилища портала — настройка kpi-sales `report_day_store_mode`:
 * читается и меняется через существующие настройки приложений портала
 * (сохранение сразу, тем же запросом, что «Настройки приложений»).
 */
export const useKpiDayStoreMode = (portalId: number) => {
    const { data, isLoading, isError } = usePortalAppSettings(portalId);
    const save = useSavePortalAppSettings();
    const descriptor = data?.apps
        .find(block => block.appCode === KPI_SALES)
        ?.settings.find(setting => setting.code === KPI_DAY_STORE_MODE_SETTING);

    const setMode = useCallback(
        (mode: KpiDayStoreMode) =>
            save.mutate({
                portalId,
                appCode: KPI_SALES,
                values: { [KPI_DAY_STORE_MODE_SETTING]: mode },
            }),
        [portalId, save],
    );

    return {
        mode: resolveKpiDayStoreMode(descriptor?.value ?? descriptor?.default),
        /** Настройка есть у бэка (старый бэк её не знает — переключатель не показываем). */
        available: descriptor !== undefined,
        isLoading,
        /** Настройки приложения портала не загрузились (это не «настройка неизвестна»). */
        loadFailed: isError,
        isSaving: save.isPending,
        setMode,
    };
};
