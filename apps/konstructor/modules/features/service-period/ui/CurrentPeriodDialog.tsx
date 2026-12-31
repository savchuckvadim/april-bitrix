'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@workspace/ui/components/dialog';
import type { CurrentPeriodDialogState } from '../hooks/use-current-period-guard';

export interface CurrentPeriodDialogProps {
    dialog: CurrentPeriodDialogState;
}

/** «Точно для действующего комплекта?»: главная кнопка ведёт в следующий период. */
export const CurrentPeriodDialog = ({ dialog }: CurrentPeriodDialogProps) => (
    <GlassDialog
        open={dialog.open}
        onOpenChange={next => (next ? undefined : dialog.onCancel())}
        size="xs"
        intensity="soft"
        cardClassName="gap-4"
    >
        <DialogHeader>
            <DialogTitle>{dialog.ask.title}</DialogTitle>
            <DialogDescription>{dialog.ask.description}</DialogDescription>
            {dialog.nextPeriodNote ? <p className="text-sm text-warning">{dialog.nextPeriodNote}</p> : null}
        </DialogHeader>
        <DialogFooter className="gap-2">
            <Button variant="outline" onClick={dialog.onConfirm}>
                {dialog.ask.confirmLabel}
            </Button>
            <Button onClick={dialog.onNextPeriod}>Перейти в следующий период</Button>
        </DialogFooter>
    </GlassDialog>
);
