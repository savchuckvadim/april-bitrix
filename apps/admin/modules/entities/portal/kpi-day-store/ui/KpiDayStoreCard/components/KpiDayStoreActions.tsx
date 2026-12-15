'use client';

import { useState } from 'react';
import { AButton, MicroSelect, SwitchField } from '@workspace/april-ui';
import {
    KPI_DAY_STORE_DEPTHS,
    KPI_DAY_STORE_TEXT,
} from '../../../consts/kpi-day-store.const';
import { useKpiDayStoreJobs } from '../../../lib/hooks/use-kpi-day-store';
import {
    historyPeriod,
    jobsResultText,
    monthPeriod,
} from '../../../lib/kpi-day-store-view';

const T = KPI_DAY_STORE_TEXT;

const DEPTH_OPTIONS = KPI_DAY_STORE_DEPTHS.map(depth => ({
    value: String(depth),
    label: T.depthOption(depth),
}));

interface KpiDayStoreActionsProps {
    domain: string;
    /** Выбранный месяц (yyyy-MM). */
    month: string;
}

/**
 * «Загрузить историю» (выбранный месяц и, по выбору, месяцы до него) и
 * «Перечитать период» (выбранный месяц, флажок «записать, даже если пусто»).
 * Ответ сервера — словами под кнопками, «уже идёт» — тоже.
 */
export const KpiDayStoreActions = ({
    domain,
    month,
}: KpiDayStoreActionsProps) => {
    const [depth, setDepth] = useState<number>(KPI_DAY_STORE_DEPTHS[0]);
    const [force, setForce] = useState(false);
    const { backfill, resync } = useKpiDayStoreJobs();
    const busy = backfill.isPending || resync.isPending;
    const last = resync.data ?? backfill.data;

    return (
        <div className="space-y-2 border-t pt-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                    {T.depthLabel}
                </span>
                <MicroSelect
                    value={String(depth)}
                    options={DEPTH_OPTIONS}
                    onChange={value => setDepth(Number(value))}
                    ariaLabel={T.depthAria}
                />
                <span title={T.backfillHint}>
                    <AButton
                        title={T.backfill}
                        size="small"
                        isActive={!busy}
                        clickHendler={() =>
                            backfill.mutate({
                                domain,
                                ...historyPeriod(month, depth, new Date()),
                            })
                        }
                    />
                </span>
                <span title={T.resyncHint}>
                    <AButton
                        title={T.resync}
                        size="small"
                        color="warning"
                        isActive={!busy}
                        clickHendler={() =>
                            resync.mutate({
                                domain,
                                ...monthPeriod(month, new Date()),
                                force,
                            })
                        }
                    />
                </span>
            </div>
            <SwitchField
                id="kpi-day-store-force"
                label={T.forceLabel}
                hint={T.forceHint}
                checked={force}
                onChange={setForce}
            />
            {last && <p className="text-sm">{jobsResultText(last)}</p>}
        </div>
    );
};
