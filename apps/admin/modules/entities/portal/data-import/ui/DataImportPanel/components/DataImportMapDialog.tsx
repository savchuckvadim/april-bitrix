'use client';

import { useMemo, useState } from 'react';
import { FieldCombobox } from '@workspace/april-ui/fields';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { candidateOptions, rowEntity } from '../../../lib/data-import-view';
import type { DataImportFieldRow } from '../../../model';
import { BitrixFieldLink } from './BitrixFieldLink';

interface DataImportMapDialogProps {
    row: DataImportFieldRow | null;
    domain: string;
    pending: boolean;
    onClose: () => void;
    onSave: (fieldName: string) => void;
}

/** Выбор поля портала для колонки — из подходящих по типу. */
export const DataImportMapDialog = ({
    row,
    domain,
    pending,
    onClose,
    onSave,
}: DataImportMapDialogProps) => {
    const [value, setValue] = useState<string>('');
    const options = useMemo(() => (row ? candidateOptions(row) : []), [row]);
    const selected = row?.candidates.find(item => item.fieldName === value);

    return (
        <GlassDialog
            open={row !== null}
            onOpenChange={open => {
                if (!open) {
                    setValue('');
                    onClose();
                }
            }}
            size="sm"
        >
            {row && (
                <div className="flex flex-col gap-4">
                    <div className="space-y-1">
                        <h3 className="text-base font-semibold">
                            {DATA_IMPORT_TEXT.mapTitle} «{row.label}»
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {DATA_IMPORT_TEXT.mapHint}
                        </p>
                    </div>
                    <FieldCombobox
                        options={options}
                        value={value || row.mapping?.fieldName}
                        onChange={setValue}
                        placeholder={DATA_IMPORT_TEXT.mapPlaceholder}
                        searchPlaceholder={DATA_IMPORT_TEXT.mapSearch}
                        emptyText={DATA_IMPORT_TEXT.noCandidates}
                    />
                    {selected && (
                        <BitrixFieldLink
                            domain={domain}
                            fieldName={selected.fieldName}
                            title={selected.title}
                            entity={rowEntity(row)}
                        />
                    )}
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={onClose}>
                            {DATA_IMPORT_TEXT.cancel}
                        </Button>
                        <Button
                            disabled={!value || pending}
                            onClick={() => onSave(value)}
                        >
                            {pending ? DATA_IMPORT_TEXT.saving : DATA_IMPORT_TEXT.save}
                        </Button>
                    </div>
                </div>
            )}
        </GlassDialog>
    );
};
