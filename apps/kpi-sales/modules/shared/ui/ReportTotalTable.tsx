'use client';

import type { FC } from 'react';
import {
    Table as ShadcnTable,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { Card } from '@workspace/ui/components/card';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@workspace/ui/components/tooltip';
import { rtableLayoutClasses, type RTableAction } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import type { TableViewDecorator } from '../lib/table-decorators';

interface ReportTotalTableProps {
    /**
     * Колонки итога: выводимое название и сумма; у колонки плана — класс
     * шапки и ячейки, подсказка шапки и текст вместо числа («—» или пусто).
     */
    columns: readonly RTableAction[];
    /**
     * Вид таблицы — как у основной таблицы: закреплённый столбец и шапка,
     * компактная шапка, заливка колонок (группы колонок у итога не
     * выводятся). Нет — как раньше.
     */
    withTableView?: TableViewDecorator;
}

/** Строка-носитель колонок итога для декоратора вида таблицы. */
const TOTALS_ROW_NAME = 'Итого';

/**
 * Итоговая таблица показателей: одна строка «Итого» с суммами по
 * колонкам. Длинное название в шапке обрезается «…», полное — в подсказке
 * (с пояснением колонки, если оно есть). Нет колонок — ничего.
 */
export const ReportTotalTable: FC<ReportTotalTableProps> = ({
    columns,
    withTableView,
}) => {
    if (columns.length === 0) {
        return null;
    }

    const view = withTableView?.([
        { name: TOTALS_ROW_NAME, actions: [...columns] },
    ]);
    const shown = view?.rows[0]?.actions ?? columns;
    const layout = view?.layout ?? {};
    const classes = rtableLayoutClasses(layout);

    return (
        <Card className={cn('my-4 p-4 bg-popover text-primary', classes.card)}>
            <ShadcnTable className="bg-popover text-primary">
                <TableHeader className={classes.header}>
                    <TableRow>
                        <TableHead
                            className={cn(
                                'w-[190px] bg-popover text-primary font-bold',
                                classes.firstHead,
                            )}
                        >
                            Показатель
                        </TableHead>
                        {shown.map((column, i) => (
                            <Tooltip key={`tooltip-total-head-${i}`}>
                                <TooltipTrigger asChild>
                                    <TableHead
                                        className={cn(
                                            'text-right bg-popover text-primary font-bold',
                                            classes.head,
                                            column.headerClassName,
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'ml-auto',
                                                classes.headerText,
                                            )}
                                        >
                                            {layout.renderColumnHeader
                                                ? layout.renderColumnHeader(
                                                      column,
                                                  )
                                                : column.name}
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
                <TableBody>
                    <TableRow className="bg-muted/50">
                        <TableCell
                            className={cn(
                                'font-bold text-lg',
                                classes.nameCell,
                            )}
                        >
                            {TOTALS_ROW_NAME}
                        </TableCell>
                        {shown.map((column, index) => (
                            <TableCell
                                key={`cell-total-${index}`}
                                className={cn(
                                    'text-right font-bold text-lg',
                                    classes.valueCell,
                                    column.cellClassName,
                                )}
                            >
                                {column.display ?? column.value}
                            </TableCell>
                        ))}
                    </TableRow>
                </TableBody>
            </ShadcnTable>
        </Card>
    );
};
