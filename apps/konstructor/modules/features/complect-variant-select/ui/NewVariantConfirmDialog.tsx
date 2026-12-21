'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { NewVariantState } from '../hooks/use-new-variant';

export interface NewVariantConfirmDialogProps {
    newVariant: NewVariantState;
}

/** Подтверждение «Нового варианта»: что станет с текущей сборкой. */
export const NewVariantConfirmDialog = ({ newVariant }: NewVariantConfirmDialogProps) => {
    const { open, confirm, onConfirm, onCancel } = newVariant.dialog;
    if (!confirm) return null;

    return (
        <GlassDialog
            open={open}
            onOpenChange={next => (next ? undefined : onCancel())}
            size="xs"
            intensity="soft"
            cardClassName="gap-4"
        >
            <DialogHeader>
                <DialogTitle>{confirm.title}</DialogTitle>
                <DialogDescription>{confirm.description}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={onCancel}>
                    Отмена
                </Button>
                <Button onClick={onConfirm}>{confirm.confirmLabel}</Button>
            </DialogFooter>
        </GlassDialog>
    );
};
