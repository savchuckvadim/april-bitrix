'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { invoiceConfirmText, type InvoiceConfirm } from '../../lib/invoice-confirm.util';

export interface InvoiceConfirmDialogProps {
    /** Что подтверждается; null — окно закрыто. */
    confirm: InvoiceConfirm | null;
    onConfirm: () => void;
    onCancel: () => void;
}

/** Подтверждение аннулирования и удаления счёта. */
export const InvoiceConfirmDialog = ({ confirm, onConfirm, onCancel }: InvoiceConfirmDialogProps) => {
    if (!confirm) return null;
    const text = invoiceConfirmText(confirm);

    return (
        <GlassDialog
            open
            onOpenChange={next => (next ? undefined : onCancel())}
            size="xs"
            intensity="soft"
            cardClassName="gap-4"
        >
            <DialogHeader>
                <DialogTitle>{text.title}</DialogTitle>
                <DialogDescription>{text.description}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={onCancel}>
                    Отмена
                </Button>
                <Button variant={text.destructive ? 'destructive' : 'default'} onClick={onConfirm}>
                    {text.confirmLabel}
                </Button>
            </DialogFooter>
        </GlassDialog>
    );
};
