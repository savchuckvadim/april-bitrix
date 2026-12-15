'use client';
import { FC } from 'react';
import {
    Table as ShadcnTable,
    TableBody,
    TableRow,
} from '@workspace/ui/components/table';
import { Card } from '@workspace/ui/components/card';
import { cn } from '@workspace/ui/lib/utils';
import { RTableHead } from './RTableHead';
import { RTableNameCell } from './RTableNameCell';
import { RTableValueCell } from './RTableValueCell';
import { rtableLayoutClasses } from './rtable-layout.util';
import { RTableProps } from './rtable.types';

/**
 * Универсальная таблица отчёта «сотрудники × показатели»: имя-ссылка на
 * user-report, значения с подстроками аннотаций (конверсии «↳ %» и планы
 * «⌖ план · %» — независимые каналы). Единственная реализация в монорепе
 * (локальная копия kpi-sales удалена, shared реэкспортирует отсюда).
 *
 * Вид (закреплённые столбец и шапка, компактная плотность, группы колонок,
 * своя шапка колонки) — необязательными пропсами; без них разметка прежняя.
 */
export const RTable: FC<RTableProps> = ({
    code,
    data,
    firstCellName,
    withLink,
    onClick,
    annotations,
    planAnnotations,
    columnHints,
    onColumnClick,
    stickyFirstColumn,
    stickyHeader,
    density,
    columnGroups,
    renderColumnHeader,
}) => {
    const layout = rtableLayoutClasses(
        { stickyFirstColumn, stickyHeader, density },
        data.length,
    );

    return (
        <Card className={cn('my-4 p-4 bg-popover text-primary', layout.card)}>
            <ShadcnTable className="bg-popover text-primary">
                <RTableHead
                    code={code}
                    firstCellName={firstCellName}
                    templateRow={data?.[0]}
                    columnHints={columnHints}
                    onColumnClick={onColumnClick}
                    layout={layout}
                    renderColumnHeader={renderColumnHeader}
                    columnGroups={columnGroups}
                />
                <TableBody>
                    {data.map((row, rowIndex) => (
                        <TableRow
                            key={`report-${code}-${row.name}-${rowIndex}`}
                            className={row.className}
                        >
                            <RTableNameCell
                                row={row}
                                withLink={withLink}
                                onClick={onClick}
                                className={layout.nameCell}
                            />
                            {row.actions.map((action, index) => {
                                const cellKey =
                                    row.id !== undefined && action.code
                                        ? `${row.id}:${action.code}`
                                        : null;
                                return (
                                    <RTableValueCell
                                        key={`cell-${code}-action-${index}`}
                                        action={action}
                                        annotation={
                                            cellKey
                                                ? annotations?.get(cellKey)
                                                : undefined
                                        }
                                        planAnnotation={
                                            cellKey
                                                ? planAnnotations?.get(cellKey)
                                                : undefined
                                        }
                                        layoutClassName={layout.valueCell}
                                    />
                                );
                            })}
                        </TableRow>
                    ))}
                </TableBody>
            </ShadcnTable>
        </Card>
    );
};
