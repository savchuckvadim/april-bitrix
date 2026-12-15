'use client';

import { MicroSegmented } from '@workspace/april-ui';
import {
    KPI_DAY_STORE_MODES,
    KPI_DAY_STORE_MODE_HINTS,
    KPI_DAY_STORE_MODE_LABELS,
    KPI_DAY_STORE_TEXT,
} from '../../../consts/kpi-day-store.const';
import { useKpiDayStoreMode } from '../../../lib/hooks/use-kpi-day-store-mode';

const OPTIONS = KPI_DAY_STORE_MODES.map(mode => ({
    value: mode,
    label: KPI_DAY_STORE_MODE_LABELS[mode],
}));

/** Режим хранилища портала: «выключено / сверка / включено» и пояснение режима. */
export const KpiDayStoreModeControl = ({ portalId }: { portalId: number }) => {
    const { mode, available, isLoading, isSaving, setMode } =
        useKpiDayStoreMode(portalId);
    if (isLoading) {
        return (
            <p className="text-sm text-muted-foreground">
                {KPI_DAY_STORE_TEXT.loading}
            </p>
        );
    }
    if (!available) return null;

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
                    if (next && next !== mode && !isSaving) setMode(next);
                }}
                ariaLabel={KPI_DAY_STORE_TEXT.modeAria}
            />
            <span
                className="text-xs text-muted-foreground"
                title={KPI_DAY_STORE_TEXT.modeSaveHint}
            >
                {KPI_DAY_STORE_MODE_HINTS[mode]}
            </span>
        </div>
    );
};
