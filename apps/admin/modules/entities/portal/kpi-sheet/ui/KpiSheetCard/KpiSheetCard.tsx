'use client';

import { useMemo, useState } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import {
    currentMonth,
    monthPeriod,
} from '@/modules/entities/portal/kpi-day-store';
import { KPI_SHEET_TEXT } from '../../consts/kpi-sheet.const';
import { useKpiSheetList } from '../../lib/hooks/use-kpi-sheet';
import { useWatchedKpiSheetStatus } from '../../lib/hooks/use-kpi-sheet-watch';
import { kpiSheetErrorText } from '../../lib/kpi-sheet-error';
import { kpiSheetPortalOf } from '../../lib/kpi-sheet-list-view';
import { KpiSheetAccountBlock } from '../shared/KpiSheetAccountBlock';
import { KpiSheetActions } from './components/KpiSheetActions';
import { KpiSheetDays } from './components/KpiSheetDays';
import { KpiSheetSettingsFacts } from './components/KpiSheetSettingsFacts';

const T = KPI_SHEET_TEXT;

/**
 * «Google-таблица KPI» в карточке портала: ключ и адрес служебной учётной
 * записи, настройки записи словами, последняя записанная дата и ошибка,
 * дни выбранного месяца и кнопки «Проверить доступ», «Записать сейчас»,
 * «Настройки». Хранилище KPI выключено — предупреждение. Только
 * суперпользователю (ручки бэка закрыты ролью).
 */
export const KpiSheetCard = ({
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
    const { status, watching, startWatch } = useWatchedKpiSheetStatus(period);
    const list = useKpiSheetList();
    const item = kpiSheetPortalOf(list.data, domain);
    const data = status.data;

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="space-y-3">
                {status.isLoading && (
                    <p className="text-sm text-muted-foreground">{T.loading}</p>
                )}
                {status.error && (
                    <p className="text-sm text-destructive">
                        {T.loadError}: {kpiSheetErrorText(status.error)}
                    </p>
                )}
                {data && (
                    <>
                        {!data.storeEnabled && (
                            <p className="rounded-md border border-warning px-3 py-2 text-sm text-warning">
                                {T.storeOff}
                            </p>
                        )}
                        <KpiSheetAccountBlock account={data} />
                        <KpiSheetSettingsFacts
                            settings={data.settings}
                            item={item}
                        />
                        <KpiSheetDays
                            month={month}
                            maxMonth={currentMonth(new Date())}
                            onMonthChange={setMonth}
                            status={data}
                        />
                        <KpiSheetActions
                            portalId={portalId}
                            status={data}
                            watching={watching}
                            onQueued={startWatch}
                        />
                    </>
                )}
            </div>
        </SectionCard>
    );
};
