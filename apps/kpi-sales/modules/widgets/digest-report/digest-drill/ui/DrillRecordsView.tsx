'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import type { DigestEmployee, DigestRecordMetricCode } from '@/modules/entities/digest';
import { useDrillRecords } from '../hooks/use-drill-records';
import { DrillPager } from './DrillPager';
import { DrillRecordRow } from './DrillRecordRow';

interface DrillRecordsViewProps {
    employee: DigestEmployee;
    code: DigestRecordMetricCode;
    query: string;
}

/** Записи KPI за числом: таблица по 50 строк. */
export const DrillRecordsView = ({ employee, code, query }: DrillRecordsViewProps) => {
    const list = useDrillRecords(employee, code, query);
    return (
        <div className="space-y-2">
            <p className="text-xs text-muted-foreground">{list.countText}</p>
            {list.isEmpty ? (
                <p className="py-3 text-sm text-muted-foreground">{list.emptyText}</p>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="text-xs">
                                <TableHead>Время</TableHead>
                                <TableHead>Тип</TableHead>
                                <TableHead>Действие</TableHead>
                                <TableHead>На когда</TableHead>
                                <TableHead>Название и комментарий</TableHead>
                                <TableHead>Клиент</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {list.items.map(item => (
                                <DrillRecordRow key={item.key} item={item} domain={list.domain} />
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            <DrillPager page={list.page} pageCount={list.pageCount} onPage={list.setPage} />
        </div>
    );
};
