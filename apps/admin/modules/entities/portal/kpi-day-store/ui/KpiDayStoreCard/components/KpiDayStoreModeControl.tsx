'use client';

import { useState } from 'react';
import { MicroSegmented } from '@workspace/april-ui';
import {
    KPI_DAY_STORE_MODES,
    KPI_DAY_STORE_MODE_HINTS,
    KPI_DAY_STORE_MODE_LABELS,
    KPI_DAY_STORE_TEXT,
} from '../../../consts/kpi-day-store.const';
import { useKpiDayStoreMode } from '../../../lib/hooks/use-kpi-day-store-mode';
import { KPI_DAY_STORE_MODE, type KpiDayStoreStatus } from '../../../model';
import { KpiDayStoreEnableDialog } from './KpiDayStoreEnableDialog';

const OPTIONS = KPI_DAY_STORE_MODES.map(mode => ({
    value: mode,
    label: KPI_DAY_STORE_MODE_LABELS[mode],
}));

interface KpiDayStoreModeControlProps {
    portalId: number;
    /** Выбранный месяц (yyyy-MM) и его состояние — для подтверждения «включено». */
    month: string;
    status: KpiDayStoreStatus | undefined;
}

/**
 * Режим хранилища портала: «выключено / сверка / включено» и пояснение
 * режима. Переход в «включено» — только после подтверждения с итогом
 * сверки за месяц. Настройки не загрузились и «сервер настройку не
 * знает» — разные пояснения.
 */
export const KpiDayStoreModeControl = ({
    portalId,
    month,
    status,
}: KpiDayStoreModeControlProps) => {
    const { mode, available, isLoading, loadFailed, isSaving, setMode } =
        useKpiDayStoreMode(portalId);
    const [confirming, setConfirming] = useState(false);

    if (isLoading) {
        return (
            <p className="text-sm text-muted-foreground">
                {KPI_DAY_STORE_TEXT.loading}
            </p>
        );
    }
    if (loadFailed) {
        return (
            <p className="text-sm text-destructive">
                {KPI_DAY_STORE_TEXT.modeLoadFailed}
            </p>
        );
    }
    if (!available) {
        return (
            <p className="text-sm text-muted-foreground">
                {KPI_DAY_STORE_TEXT.modeUnknown}
            </p>
        );
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
                {KPI_DAY_STORE_TEXT.modeLabel}
            </span>
            <MicroSegmented
                options={OPTIONS}
                value={mode}
                onChange={value => {
                    const next = KPI_DAY_STORE_MODES.find(
                        item => item === value,
                    );
                    if (!next || next === mode || isSaving) return;
                    if (next === KPI_DAY_STORE_MODE.on) setConfirming(true);
                    else setMode(next);
                }}
                ariaLabel={KPI_DAY_STORE_TEXT.modeAria}
            />
            <span
                className="text-xs text-muted-foreground"
                title={KPI_DAY_STORE_TEXT.modeSaveHint}
            >
                {KPI_DAY_STORE_MODE_HINTS[mode]}
            </span>
            <KpiDayStoreEnableDialog
                open={confirming}
                month={month}
                status={status}
                saving={isSaving}
                onCancel={() => setConfirming(false)}
                onConfirm={() => {
                    setConfirming(false);
                    setMode(KPI_DAY_STORE_MODE.on);
                }}
            />
        </div>
    );
};
