'use client';

import { TableCell, TableRow } from '@workspace/ui/components/table';
import {
    columnFilledText,
    columnOutcomeView,
    DATA_IMPORT_PREVIEW_TEXT,
    type DataImportColumnRow,
} from '@/modules/entities/data-import';
import { HintBadge } from '../common/HintBadge';
import { ColumnDestinations } from './ColumnDestinations';

interface ColumnRowProps {
    row: DataImportColumnRow;
    domain: string;
}

/** Колонка файла: заголовок, наша колонка, куда в Битриксе, что будет. */
export const ColumnRow = ({ row, domain }: ColumnRowProps) => {
    const outcome = columnOutcomeView(row);
    const filled = columnFilledText(row);
    return (
        <TableRow>
            <TableCell className="align-top font-medium whitespace-normal">{row.header}</TableCell>
            <TableCell className="align-top text-xs whitespace-normal">
                {row.title ?? DATA_IMPORT_PREVIEW_TEXT.empty}
            </TableCell>
            <TableCell className="min-w-56 align-top text-xs">
                <ColumnDestinations domain={domain} destinations={row.destinations} />
            </TableCell>
            <TableCell className="align-top">
                <HintBadge tone={outcome.tone} hint={outcome.hint}>
                    {outcome.label}
                </HintBadge>
                {filled && <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">{filled}</div>}
            </TableCell>
        </TableRow>
    );
};
