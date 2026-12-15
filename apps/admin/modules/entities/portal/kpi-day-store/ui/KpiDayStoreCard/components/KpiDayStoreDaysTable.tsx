'use client';

import { KPI_DAY_STORE_TEXT } from '../../../consts/kpi-day-store.const';
import {
    checkText,
    shortDay,
    type KpiDayRowView,
} from '../../../lib/kpi-day-store-view';
import { KpiDayStoreDayCells } from './KpiDayStoreDayCells';

const C = KPI_DAY_STORE_TEXT.columns;

interface KpiDayStoreDaysTableProps {
    rows: readonly KpiDayRowView[];
    /** Сервер отдаёт звонки — колонки звонков рядом с записями. */
    withCalls: boolean;
}

/** Дни месяца: записи «ОП KPI» (и звонки, если есть) — состояние, строк, загружен, закрыт, сверка. */
export const KpiDayStoreDaysTable = ({
    rows,
    withCalls,
}: KpiDayStoreDaysTableProps) => {
    const sourceHead = (title: string) => (
        <>
            <th className="text-left font-normal">
                {title}: {C.status.toLowerCase()}
            </th>
            <th className="text-right font-normal">{C.rows}</th>
            <th className="text-right font-normal">{C.syncedAt}</th>
            <th className="text-center font-normal">{C.closed}</th>
        </>
    );
    return (
        <div className="max-h-[480px] overflow-auto">
            <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                    <tr>
                        <th className="text-left font-normal">{C.day}</th>
                        {sourceHead(KPI_DAY_STORE_TEXT.records)}
                        <th className="text-left font-normal">{C.check}</th>
                        {withCalls && sourceHead(KPI_DAY_STORE_TEXT.calls)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.day} className="border-t">
                            <td className="py-1">{shortDay(row.day)}</td>
                            <KpiDayStoreDayCells day={row.records} />
                            <td
                                className="py-1 text-xs text-muted-foreground"
                                title={
                                    row.records.check?.sample.join('\n') ||
                                    undefined
                                }
                            >
                                {checkText(row.records.check)}
                            </td>
                            {withCalls && (
                                <KpiDayStoreDayCells day={row.calls} />
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
