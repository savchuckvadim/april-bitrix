'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { displayName } from '../../../lib/onec-catalog-item.util';
import { entityLabel } from '../../../lib/onec-import-report.util';
import type { OnecMovedMapping } from '../../../model';

export interface OnecMovedMappingsTableProps {
    moved: OnecMovedMapping[];
    applied: boolean;
}

/**
 * Соответствия, которые переезжают на элемент с тем же кодом и именем, но
 * новым guid: бухгалтер пересоздал элемент в 1С, наша связь сохраняется.
 */
export function OnecMovedMappingsTable({ moved, applied }: OnecMovedMappingsTableProps) {
    return (
        <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">
                {applied
                    ? 'Соответствия переехали на новый guid:'
                    : 'Соответствия переедут на новый guid:'}
            </p>
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Что</TableHead>
                            <TableHead>Наш код</TableHead>
                            <TableHead>Справочник</TableHead>
                            <TableHead>Элемент</TableHead>
                            <TableHead>Было → стало</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {moved.map(entry => (
                            <TableRow key={`${entry.entityType}-${entry.entityCode}-${entry.catalog}-${entry.fromKey}`}>
                                <TableCell>{entityLabel(entry.entityType)}</TableCell>
                                <TableCell className="font-mono text-xs">{entry.entityCode}</TableCell>
                                <TableCell>{entry.catalog}</TableCell>
                                <TableCell>{displayName(entry.name)}</TableCell>
                                <TableCell className="font-mono text-xs text-muted-foreground">
                                    {entry.fromKey} → {entry.toKey}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
