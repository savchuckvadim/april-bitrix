'use client';
import { ThemeTogglePanel } from '@workspace/theme';
import { useQuickPeriod } from '@/modules/feature/report-flow';
import { useReportPeriod } from '../hooks/use-report-header';
import { CalculatedAtNote } from './CalculatedAtNote';
import { ReportQuickPeriod } from './ReportQuickPeriod';

/**
 * Левая часть хедера: переключатель темы + «KPI» с периодом отчёта и, если
 * отчёт взят из сохранённого расчёта, строка о времени расчёта. На
 * вкладках, где период управляет данными, вместо подписи периода —
 * быстрые периоды «День / Неделя / Месяц» со стрелками.
 */
export const ReportTitle = () => {
    const period = useReportPeriod();
    const quick = useQuickPeriod();
    const withQuickPeriod = quick.isVisible;

    return (
        <div className="flex flex-row flex-wrap items-center gap-y-1">
            <ThemeTogglePanel align="start" />
            <h1 className="text-md ml-2 font-bold">
                KPI
                {!withQuickPeriod && (
                    <span className="text-foreground-muted ml-2 text-xs">
                        {period}
                    </span>
                )}
            </h1>
            {withQuickPeriod && (
                <div className="ml-3">
                    <ReportQuickPeriod quick={quick} />
                </div>
            )}
            <CalculatedAtNote />
        </div>
    );
};
