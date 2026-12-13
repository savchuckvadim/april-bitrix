'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { DATA_IMPORT_PREVIEW_TEXT } from '@/modules/entities/data-import';
import type { DataImportColumnsResult } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { TextList } from '../common/TextList';
import { ColumnRow } from './ColumnRow';

const T = DATA_IMPORT_PREVIEW_TEXT.columns;

interface PreviewColumnsTableProps {
    domain: string;
    result: DataImportColumnsResult;
    /** Замечания к колонкам файла целиком (повтор колонки и т.п.). */
    warnings: readonly string[];
}

/**
 * Колонки файла напротив того, куда они запишутся в Битриксе, и что с
 * каждой будет: запишем, пропустим (поля нет на портале), не распознали,
 * пустая. Поля портала сверяет бэк по той же карте, что и запись.
 */
export const PreviewColumnsTable = ({ domain, result, warnings }: PreviewColumnsTableProps) => (
    <div className="space-y-2">
        <h4 className="text-sm font-medium">{T.title}</h4>
        {result.loading && <NoteText>{T.loading}</NoteText>}
        {result.error && <NoteText kind="warning">{result.error}</NoteText>}
        {result.columns && !result.columns.portalChecked && <NoteText kind="warning">{T.unchecked}</NoteText>}
        {result.columns && (
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{T.header}</TableHead>
                        <TableHead>{T.ours}</TableHead>
                        <TableHead>{T.target}</TableHead>
                        <TableHead>{T.outcome}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {result.columns.columns.map((row, index) => (
                        <ColumnRow key={`${index}-${row.header}`} row={row} domain={domain} />
                    ))}
                </TableBody>
            </Table>
        )}
        <TextList title={T.warnings} items={warnings} tone="warning" />
    </div>
);
