'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    DATA_IMPORT_TEXT,
    type DataImportListItem,
    type DataImportViewer,
} from '@/modules/entities/data-import';
import type { DataImportListPending } from '@/modules/feature/data-import';
import { ImportRow } from './ImportRow';

export interface ImportsTableProps {
    items: readonly DataImportListItem[];
    names: ReadonlyMap<string, string>;
    viewer: DataImportViewer;
    openId: string | null;
    pending: DataImportListPending | null;
    commandError: { importId: string; text: string } | null;
    onOpen: (importId: string) => void;
    onCancel: (importId: string) => void;
    onRollback: (item: DataImportListItem) => void;
}

const T = DATA_IMPORT_TEXT.list;

/** Таблица загрузок портала, новые сверху. */
export const ImportsTable = ({ items, commandError, ...rest }: ImportsTableProps) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>{T.file}</TableHead>
                <TableHead>{T.who}</TableHead>
                <TableHead>{T.when}</TableHead>
                <TableHead>{T.status}</TableHead>
                <TableHead>{T.progress}</TableHead>
                <TableHead className="text-right">{T.actions}</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {items.map(item => (
                <ImportRow
                    key={item.importId}
                    item={item}
                    error={commandError && commandError.importId === item.importId ? commandError.text : null}
                    {...rest}
                />
            ))}
        </TableBody>
    </Table>
);
