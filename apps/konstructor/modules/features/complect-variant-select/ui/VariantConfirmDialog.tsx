'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { VariantConfirm } from '@/modules/entities/complect-variant';

export interface VariantConfirmDialogProps {
    /** Что спросить; null — окно закрыто */
    confirm: VariantConfirm | null;
    onConfirm: () => void;
    onCancel: () => void;
}

/** «Новый вариант» или открытие другого: что станет с текущей сборкой. */
export const VariantConfirmDialog = ({ confirm, onConfirm, onCancel }: VariantConfirmDialogProps) => {
    if (!confirm) return null;

    return (
        <GlassDialog
            open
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
