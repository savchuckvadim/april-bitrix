'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import { sectionHasChanges } from '../../../lib/onec-import-report.util';
import type { OnecImportSection } from '../../../model';

export interface OnecImportSectionsTableProps {
    sections: OnecImportSection[];
}

/** Счётчики по каждому справочнику; справочники с изменениями выделены. */
export function OnecImportSectionsTable({ sections }: OnecImportSectionsTableProps) {
    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Справочник</TableHead>
                        <TableHead className="text-right">Добавлено</TableHead>
                        <TableHead className="text-right">Изменено</TableHead>
                        <TableHead className="text-right">Удалено</TableHead>
                        <TableHead className="text-right">Вернулось</TableHead>
                        <TableHead className="text-right">Без изменений</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sections.map(section => (
                        <TableRow
                            key={section.catalog}
                            className={cn(!sectionHasChanges(section) && 'text-muted-foreground')}
                        >
                            <TableCell className="font-medium">{section.catalog}</TableCell>
                            <TableCell className={cn('text-right tabular-nums', section.created > 0 && 'text-success')}>
                                {section.created}
                            </TableCell>
                            <TableCell className={cn('text-right tabular-nums', section.updated > 0 && 'text-info')}>
                                {section.updated}
                            </TableCell>
                            <TableCell className={cn('text-right tabular-nums', section.removed > 0 && 'text-warning')}>
                                {section.removed}
                            </TableCell>
                            <TableCell className={cn('text-right tabular-nums', section.restored > 0 && 'text-info')}>
                                {section.restored}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                                {section.unchanged}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
