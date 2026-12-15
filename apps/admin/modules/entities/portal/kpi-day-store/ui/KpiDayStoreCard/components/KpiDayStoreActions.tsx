'use client';

import { useState } from 'react';
import { AButton, MicroSelect, SwitchField } from '@workspace/april-ui';
import {
    KPI_DAY_STORE_DEPTHS,
    KPI_DAY_STORE_TEXT,
} from '../../../consts/kpi-day-store.const';
import { useKpiDayStoreJobs } from '../../../lib/hooks/use-kpi-day-store';
import { kpiDayStoreErrorText } from '../../../lib/kpi-day-store-error';
import {
    historyPeriod,
    jobsResultText,
    monthPeriod,
} from '../../../lib/kpi-day-store-view';
import {
    KPI_DAY_STORE_JOBS_STATUS,
    type KpiDayStoreJobsResult,
} from '../../../model';

const T = KPI_DAY_STORE_TEXT;

const DEPTH_OPTIONS = KPI_DAY_STORE_DEPTHS.map(depth => ({
    value: String(depth),
    label: T.depthOption(depth),
}));

/** Ответ последней операции: текст и тон строки. */
interface LastOutcome {
    text: string;
    tone: 'ok' | 'warning' | 'error';
}

const OUTCOME_CLASS: Record<LastOutcome['tone'], string> = {
    ok: 'text-sm',
    warning: 'text-sm text-warning',
    error: 'text-sm text-destructive',
};

interface KpiDayStoreActionsProps {
    domain: string;
    /** Выбранный месяц (yyyy-MM); при смене месяца блок рисуется заново. */
    month: string;
}

/**
 * «Загрузить историю» (выбранный месяц и, по выбору, месяцы до него) и
 * «Перечитать период» (выбранный месяц, флажок «записать, даже если
 * пусто» — сбрасывается после перечитки). Под кнопками — ответ последней
 * операции словами, в т. ч. «уже идёт» и ошибка.
 */
export const KpiDayStoreActions = ({
    domain,
    month,
}: KpiDayStoreActionsProps) => {
    const [depth, setDepth] = useState<number>(KPI_DAY_STORE_DEPTHS[0]);
    const [force, setForce] = useState(false);
    const [last, setLast] = useState<LastOutcome | null>(null);
    const { backfill, resync } = useKpiDayStoreJobs();
    const busy = backfill.isPending || resync.isPending;

    const callbacks = {
        onSuccess: (result: KpiDayStoreJobsResult) =>
            setLast({
                text: jobsResultText(result),
                tone:
                    result.status === KPI_DAY_STORE_JOBS_STATUS.alreadyRunning
                        ? 'warning'
                        : 'ok',
            }),
        onError: (error: unknown) =>
            setLast({ text: kpiDayStoreErrorText(error), tone: 'error' }),
    };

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
                            backfill.mutate(
                                {
                                    domain,
                                    ...historyPeriod(month, depth, new Date()),
                                },
                                callbacks,
                            )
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
                            resync.mutate(
                                {
                                    domain,
                                    ...monthPeriod(month, new Date()),
                                    force,
                                },
                                {
                                    ...callbacks,
                                    onSettled: () => setForce(false),
                                },
                            )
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
            {last && <p className={OUTCOME_CLASS[last.tone]}>{last.text}</p>}
        </div>
    );
};
