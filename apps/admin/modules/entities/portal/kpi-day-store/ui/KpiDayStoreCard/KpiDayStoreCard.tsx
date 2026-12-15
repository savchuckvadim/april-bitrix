'use client';

import { useMemo, useState } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { KPI_DAY_STORE_TEXT } from '../../consts/kpi-day-store.const';
import { useKpiDayStoreStatus } from '../../lib/hooks/use-kpi-day-store';
import { kpiDayStoreErrorText } from '../../lib/kpi-day-store-error';
import {
    currentMonth,
    kpiDayRows,
    monthPeriod,
} from '../../lib/kpi-day-store-view';
import type { KpiDayStoreSource } from '../../model';
import { KpiDayStoreActions } from './components/KpiDayStoreActions';
import { KpiDayStoreDaysTable } from './components/KpiDayStoreDaysTable';
import { KpiDayStoreModeControl } from './components/KpiDayStoreModeControl';

const T = KPI_DAY_STORE_TEXT;

const summaryText = ({ summary }: KpiDayStoreSource): string =>
    T.summaryLine(
        summary.ok,
        summary.error,
        summary.missing,
        summary.closed,
        summary.rows,
    );

/**
 * «Хранилище KPI» в карточке портала: режим (через настройки приложения
 * портала), дни выбранного месяца — записи «ОП KPI» и звонки рядом
 * (состояние, строк, когда загружен, закрыт ли, ошибка, итог сверки) — и
 * постановка загрузки истории и перечитки. Только суперпользователю
 * (ручки бэка закрыты ролью).
 */
export const KpiDayStoreCard = ({
    portalId,
    domain,
}: {
    portalId: number;
    domain: string;
}) => {
    const [month, setMonth] = useState(() => currentMonth(new Date()));
    const period = useMemo(
        () => ({ domain, ...monthPeriod(month, new Date()) }),
        [domain, month],
    );
    const { data, isLoading, error } = useKpiDayStoreStatus(period);
    const rows = useMemo(() => (data ? kpiDayRows(data) : []), [data]);

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="space-y-3">
                <KpiDayStoreModeControl
                    portalId={portalId}
                    month={month}
                    status={data}
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    {T.monthLabel}
                    <input
                        type="month"
                        value={month}
                        max={currentMonth(new Date())}
                        onChange={event => {
                            if (event.target.value)
                                setMonth(event.target.value);
                        }}
                        className="h-7 rounded-md border bg-background px-2 text-sm text-foreground"
                    />
                </label>
                {isLoading && (
                    <p className="text-sm text-muted-foreground">{T.loading}</p>
                )}
                {error && (
                    <p className="text-sm text-destructive">
                        {T.loadError}: {kpiDayStoreErrorText(error)}
                    </p>
                )}
                {data && (
                    <>
                        <p className="text-xs">
                            <b>{T.records}:</b> {summaryText(data)}
                        </p>
                        <p className="text-xs">
                            <b>{T.calls}:</b>{' '}
                            {data.calls
                                ? summaryText(data.calls)
                                : T.callsMissing}
                        </p>
                        <KpiDayStoreDaysTable
                            rows={rows}
                            withCalls={data.calls !== undefined}
                        />
                    </>
                )}
                {/* Новый месяц — блок заново: флажок и ответ прошлой операции сброшены */}
                <KpiDayStoreActions key={month} domain={domain} month={month} />
            </div>
        </SectionCard>
    );
};
