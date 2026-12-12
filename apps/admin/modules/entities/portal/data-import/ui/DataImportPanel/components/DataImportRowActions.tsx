'use client';

import { Button } from '@workspace/ui/components/button';
import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { rowActions } from '../../../lib/data-import-view';
import type { DataImportFieldRow } from '../../../model';

interface DataImportRowActionsProps {
    row: DataImportFieldRow;
    busy: boolean;
    onMap: (row: DataImportFieldRow) => void;
    onUnmap: (row: DataImportFieldRow) => void;
    onInstall: (row: DataImportFieldRow) => void;
}

/** Действия строки: сопоставить, убрать сопоставление, установить наше поле. */
export const DataImportRowActions = ({
    row,
    busy,
    onMap,
    onUnmap,
    onInstall,
}: DataImportRowActionsProps) => {
    const can = rowActions(row, busy);
    return (
        <div className="flex flex-wrap gap-2">
            <Button
                size="sm"
                variant="outline"
                disabled={!can.map}
                title={row.candidates.length ? undefined : DATA_IMPORT_TEXT.noCandidates}
                onClick={() => onMap(row)}
            >
                {DATA_IMPORT_TEXT.map}
            </Button>
            {row.mapping && (
                <Button
                    size="sm"
                    variant="ghost"
                    disabled={!can.unmap}
                    onClick={() => onUnmap(row)}
                >
                    {DATA_IMPORT_TEXT.unmap}
                </Button>
            )}
            {rowActions(row).install && (
                <Button
                    size="sm"
                    disabled={!can.install}
                    onClick={() => onInstall(row)}
                >
                    {DATA_IMPORT_TEXT.install}
                </Button>
            )}
        </div>
    );
};
