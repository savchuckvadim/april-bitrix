'use client';

import { TableCell, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import type { DigestMetricCode, DigestRow } from '@/modules/entities/digest';
import { isDrillableValue } from '../../lib/digest-drill.util';
import {
    cellLinesOf,
    isPendingCell,
    type DigestCellContext,
} from '../lib/digest-table.util';
import { DigestMetricCell } from './DigestMetricCell';

interface DigestTableRowProps {
    row: DigestRow;
    columns: readonly DigestMetricCode[];
    context: DigestCellContext;
    focused: boolean;
    onFocus: (userId: number) => void;
    onOpenCell: (userId: number, code: DigestMetricCode) => void;
}

/** Строка сотрудника: имя (клик — фокус), метрики с разбивками (клик по числу — список). */
export const DigestTableRow = ({
    row,
    columns,
    context,
    focused,
    onFocus,
    onOpenCell,
}: DigestTableRowProps) => (
    <TableRow className={cn(focused && 'bg-primary/10')}>
        <TableCell className="font-medium">
            <button
                type="button"
                className={cn(
                    'text-left hover:text-primary',
                    focused && 'text-primary',
                )}
                title={focused ? 'Снять фокус' : 'Показать только этого сотрудника'}
                onClick={() => onFocus(row.userId)}
            >
                {row.name}
            </button>
        </TableCell>
        {columns.map(code => {
            const pending = isPendingCell(code, context);
            return (
                <DigestMetricCell
                    key={code}
                    code={code}
                    value={row.values[code]}
                    lines={cellLinesOf(row, code, context)}
                    pending={pending}
                    onOpen={
                        !pending && isDrillableValue(code, row.values[code])
                            ? () => onOpenCell(row.userId, code)
                            : undefined
                    }
                />
            );
        })}
    </TableRow>
);
