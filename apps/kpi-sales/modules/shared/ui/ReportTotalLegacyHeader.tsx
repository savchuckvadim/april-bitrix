'use client';

import type { FC } from 'react';
import {
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@workspace/ui/components/tooltip';
import {
    RTABLE_HEADER_TEXT_CLASS,
    type RTableAction,
} from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import { TOTAL_FIRST_CELL_NAME } from './report-total-table.classes';

interface ReportTotalLegacyHeaderProps {
    columns: readonly RTableAction[];
}

/**
 * Прежняя шапка итоговой таблицы (без вида таблицы — например, у
 * AI-витрины): длинное название обрезается «…», полное — в подсказке с
 * пояснением колонки.
 */
export const ReportTotalLegacyHeader: FC<ReportTotalLegacyHeaderProps> = ({
    columns,
}) => (
    <TableHeader>
        <TableRow>
            <TableHead className="w-[190px] bg-popover text-primary font-bold">
                {TOTAL_FIRST_CELL_NAME}
            </TableHead>
            {columns.map((column, i) => (
                <Tooltip key={`tooltip-total-head-${i}`}>
                    <TooltipTrigger asChild>
                        <TableHead
                            className={cn(
                                'text-right bg-popover text-primary font-bold',
                                column.headerClassName,
                            )}
                        >
                            <span
                                className={cn(
                                    'ml-auto',
                                    RTABLE_HEADER_TEXT_CLASS,
                                )}
                            >
                                {column.name}
                            </span>
                        </TableHead>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[320px] whitespace-pre-line text-xs">
                        <div>{column.name}</div>
                        {column.headerHint && (
                            <div className="opacity-80">
                                {column.headerHint}
                            </div>
                        )}
                    </TooltipContent>
                </Tooltip>
            ))}
        </TableRow>
    </TableHeader>
);
