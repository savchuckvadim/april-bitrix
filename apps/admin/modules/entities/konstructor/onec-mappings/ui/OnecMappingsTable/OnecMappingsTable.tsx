'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import type { OnecMappingColumn, OnecMappingRowView } from '../../model';
import { OnecMappingRow } from './components/OnecMappingRow';

export interface OnecMappingsTableProps {
    columns: OnecMappingColumn[];
    rows: OnecMappingRowView[];
    /** Элементы справочников ещё грузятся — выбор ждёт. */
    optionsLoading: boolean;
    disabled: boolean;
    onPick: (key: string, value: string) => void;
    onAccept: (key: string) => void;
    onClear: (key: string) => void;
}

/** Таблица вкладки: наша запись слева, справа по ячейке на справочник 1С. */
export function OnecMappingsTable({
    columns,
    rows,
    optionsLoading,
    disabled,
    onPick,
    onAccept,
    onClear,
}: OnecMappingsTableProps) {
    return (
        <div className="flex flex-col gap-2">
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="min-w-56">Наша запись</TableHead>
                            {columns.map(column => (
                                <TableHead key={column.slot} className="min-w-64">
                                    {column.title}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map(row => (
                            <OnecMappingRow
                                key={row.entityCode}
                                row={row}
                                optionsLoading={optionsLoading}
                                disabled={disabled}
                                onPick={onPick}
                                onAccept={onAccept}
                                onClear={onClear}
                            />
                        ))}
                    </TableBody>
                </Table>
            </div>
            <p className="text-xs text-muted-foreground">
                Папки справочников в выборе не показываются: соответствие
                ставится на элемент.
            </p>
        </div>
    );
}
