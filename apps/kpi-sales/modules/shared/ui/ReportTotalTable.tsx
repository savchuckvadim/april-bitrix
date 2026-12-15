'use client';

import type { FC } from 'react';
import {
    Table as ShadcnTable,
    TableBody,
    TableCell,
    TableRow,
} from '@workspace/ui/components/table';
import { Card } from '@workspace/ui/components/card';
import {
    RTableHead,
    rtableLayoutClasses,
    type RTableAction,
} from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import type { TableViewDecorator } from '../lib/table-decorators';
import { ReportTotalLegacyHeader } from './ReportTotalLegacyHeader';
import {
    TOTAL_FIRST_CELL_NAME,
    TOTAL_HEAD_CLASS,
    TOTAL_ROW_CLASS,
    TOTAL_ROW_NAME,
    TOTAL_STICKY_NAME_CELL_CLASS,
} from './report-total-table.classes';

interface ReportTotalTableProps {
    /**
     * Колонки итога: выводимое название и сумма; у колонки плана — класс
     * шапки и ячейки, подсказка шапки и текст вместо числа («—» или пусто).
     */
    columns: readonly RTableAction[];
    /**
     * Вид таблицы — как у основной таблицы: закреплённый столбец и шапка,
     * группы колонок, короткие названия или иконки, заливка колонок. Нет —
     * прежняя шапка.
     */
    withTableView?: TableViewDecorator;
}

/**
 * Итоговая таблица показателей: одна строка «Итого» с суммами по
 * колонкам. Без вида таблицы — прежняя шапка (длинное название обрезается
 * «…», полное — в подсказке); с видом — та же шапка, что у основной таблицы
 * (RTableHead): группы колонок над короткими названиями и иконками.
 * Нет колонок — ничего.
 */
export const ReportTotalTable: FC<ReportTotalTableProps> = ({
    columns,
    withTableView,
}) => {
    if (columns.length === 0) {
        return null;
    }

    const view = withTableView?.([
        { name: TOTAL_ROW_NAME, actions: [...columns] },
    ]);
    const shown = view?.rows[0]?.actions ?? columns;
    const layout = view?.layout ?? {};
    const classes = rtableLayoutClasses(layout, 1);

    return (
        <Card className={cn('my-4 p-4 bg-popover text-primary', classes.card)}>
            <ShadcnTable className="bg-popover text-primary">
                {view ? (
                    <RTableHead
                        code="report-total"
                        firstCellName={TOTAL_FIRST_CELL_NAME}
                        templateRow={{
                            name: TOTAL_ROW_NAME,
                            actions: [...shown],
                        }}
                        layout={{
                            ...classes,
                            firstHead: cn(TOTAL_HEAD_CLASS, classes.firstHead),
                            head: cn(TOTAL_HEAD_CLASS, classes.head),
                        }}
                        renderColumnHeader={layout.renderColumnHeader}
                        columnGroups={layout.columnGroups}
                    />
                ) : (
                    <ReportTotalLegacyHeader columns={columns} />
                )}
                <TableBody>
                    <TableRow className={TOTAL_ROW_CLASS}>
                        <TableCell
                            className={cn(
                                'font-bold text-lg',
                                classes.nameCell,
                                layout.stickyFirstColumn &&
                                    TOTAL_STICKY_NAME_CELL_CLASS,
                            )}
                        >
                            {TOTAL_ROW_NAME}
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
