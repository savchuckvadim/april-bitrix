'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    DIGEST_METRIC_BY_CODE,
    type DigestMetricCode,
    type DigestMetricValues,
    type DigestRow,
} from '@/modules/entities/digest';
import {
    isPendingCell,
    type DigestCellContext,
    type DigestSort,
    type DigestSortKey,
} from '../lib/digest-table.util';
import { DigestMetricCell } from './DigestMetricCell';
import { DigestTableHead } from './DigestTableHead';
import { DigestTableRow } from './DigestTableRow';

interface DigestTableViewProps {
    rows: DigestRow[];
    totals: DigestMetricValues;
    /** Видимые колонки (порядок показа). */
    columns: readonly DigestMetricCode[];
    sort: DigestSort;
    onSort: (key: DigestSortKey) => void;
    context: DigestCellContext;
    focusUserId: number | null;
    onFocus: (userId: number) => void;
    onOpenCell: (userId: number, code: DigestMetricCode) => void;
}

/** Таблица сотрудник × метрики с итоговой строкой. */
export const DigestTableView = ({
    rows,
    totals,
    columns,
    sort,
    onSort,
    context,
    focusUserId,
    onFocus,
    onOpenCell,
}: DigestTableViewProps) => (
    <div className="overflow-x-auto">
        <Table className="text-sm">
            <TableHeader>
                <TableRow>
                    <DigestTableHead
                        sortKey="name"
                        label="Сотрудник"
                        sort={sort}
                        onSort={onSort}
                        align="left"
                    />
                    {columns.map(code => (
                        <DigestTableHead
                            key={code}
                            sortKey={code}
                            label={DIGEST_METRIC_BY_CODE[code].short}
                            hint={DIGEST_METRIC_BY_CODE[code].hint}
                            sort={sort}
                            onSort={onSort}
                        />
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map(row => (
                    <DigestTableRow
                        key={row.userId}
                        row={row}
                        columns={columns}
                        context={context}
                        focused={focusUserId === row.userId}
                        onFocus={onFocus}
                        onOpenCell={onOpenCell}
                    />
                ))}
                {rows.length > 1 && (
                    <TableRow className="border-t-2">
                        <TableCell className="font-semibold">Итого</TableCell>
                        {columns.map(code => (
                            <DigestMetricCell
                                key={code}
                                code={code}
                                value={totals[code]}
                                pending={isPendingCell(code, context)}
                                bold
                            />
                        ))}
                    </TableRow>
                )}
            </TableBody>
        </Table>
    </div>
);
