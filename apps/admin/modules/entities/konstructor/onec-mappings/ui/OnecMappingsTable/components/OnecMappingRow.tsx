'use client';

import { TableCell, TableRow } from '@workspace/ui/components/table';
import type { OnecMappingRowView } from '../../../model';
import { OnecMappingCellEditor } from './OnecMappingCellEditor';

export interface OnecMappingRowProps {
    row: OnecMappingRowView;
    optionsLoading: boolean;
    disabled: boolean;
    onPick: (key: string, value: string) => void;
    onAccept: (key: string) => void;
    onClear: (key: string) => void;
}

/** Строка: наше название, код и подсказка, затем ячейки по справочникам. */
export function OnecMappingRow({
    row,
    optionsLoading,
    disabled,
    onPick,
    onAccept,
    onClear,
}: OnecMappingRowProps) {
    return (
        <TableRow className="align-top">
            <TableCell className="whitespace-normal">
                <div className="font-medium">{row.entityName}</div>
                <div className="text-xs text-muted-foreground">
                    <span className="font-mono">{row.entityCode}</span>
                    {row.hint && <span> · {row.hint}</span>}
                </div>
            </TableCell>
            {row.cells.map(({ slot, view }) => (
                <TableCell key={slot} className="whitespace-normal">
                    {view ? (
                        <OnecMappingCellEditor
                            cell={view}
                            loading={optionsLoading}
                            disabled={disabled}
                            onPick={value => onPick(view.key, value)}
                            onAccept={() => onAccept(view.key)}
                            onClear={() => onClear(view.key)}
                        />
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    )}
                </TableCell>
            ))}
        </TableRow>
    );
}
