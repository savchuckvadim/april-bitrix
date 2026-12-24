'use client';

import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { rowEntity, shownField } from '../../../lib/data-import-view';
import type { DataImportFieldRow } from '../../../model';
import { BitrixFieldLink } from './BitrixFieldLink';

interface DataImportFieldCellProps {
    row: DataImportFieldRow;
    domain: string;
}

/** Поле портала, в которое пишет колонка (со ссылкой в Битрикс). */
export const DataImportFieldCell = ({ row, domain }: DataImportFieldCellProps) => {
    const field = shownField(row);
    if (!field) {
        return (
            <span className="text-sm text-muted-foreground">
                {DATA_IMPORT_TEXT.noField}
            </span>
        );
    }
    return (
        <div className="flex flex-col gap-1">
            {field.onPortal ? (
                <BitrixFieldLink
                    domain={domain}
                    fieldName={field.fieldName}
                    title={field.title}
                    entity={rowEntity(row)}
                />
            ) : (
                <span className="font-mono text-xs text-muted-foreground line-through">
                    {field.fieldName}
                </span>
            )}
            {field.own && (
                <span className="text-[11px] text-muted-foreground">
                    {DATA_IMPORT_TEXT.ourField}
                    {row.ownField && !row.ownField.inPortalModel
                        ? ` · ${DATA_IMPORT_TEXT.notInModel}`
                        : ''}
                </span>
            )}
        </div>
    );
};
