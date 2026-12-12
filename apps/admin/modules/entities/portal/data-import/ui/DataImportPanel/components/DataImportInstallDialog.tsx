'use client';

import { GlassDialog } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { installConfirmText } from '../../../lib/data-import-view';
import type { DataImportFieldRow } from '../../../model';

interface DataImportInstallDialogProps {
    row: DataImportFieldRow | null;
    domain: string;
    pending: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

/** Подтверждение: на портал будет добавлено наше поле. */
export const DataImportInstallDialog = ({
    row,
    domain,
    pending,
    onClose,
    onConfirm,
}: DataImportInstallDialogProps) => (
    <GlassDialog
        open={row !== null}
        onOpenChange={open => !open && onClose()}
        size="sm"
    >
        {row && (
            <div className="flex flex-col gap-4">
                <h3 className="text-base font-semibold">
                    {DATA_IMPORT_TEXT.installTitle}
                </h3>
                <p className="text-sm">{installConfirmText(domain, row)}</p>
                {row.ownField && (
                    <p className="font-mono text-xs text-muted-foreground">
                        {row.ownField.fieldName}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={onClose}>
                        {DATA_IMPORT_TEXT.cancel}
                    </Button>
                    <Button disabled={pending} onClick={onConfirm}>
                        {pending
                            ? DATA_IMPORT_TEXT.installing
                            : DATA_IMPORT_TEXT.installConfirm}
                    </Button>
                </div>
            </div>
        )}
    </GlassDialog>
);
