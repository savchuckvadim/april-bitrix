'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { PresentationGateState } from '../hooks/use-presentation-gate';
import { PresentationQuestion } from './PresentationQuestion';

export interface PresentationGateDialogProps {
    gate: PresentationGateState;
}

/** Окно перед формированием КП: документы идут в продолжение презентации или нет. */
export const PresentationGateDialog = ({ gate }: PresentationGateDialogProps) => (
    <GlassDialog open={gate.open} onOpenChange={gate.setOpen} size="xs" intensity="soft" cardClassName="gap-4">
        <DialogHeader>
            <DialogTitle>Документы в продолжение презентации?</DialogTitle>
            <DialogDescription>
                У сделки есть презентации. Ответ уйдёт вместе с КП в поток продаж.
            </DialogDescription>
        </DialogHeader>
        <PresentationQuestion view={gate.view} onAnswer={gate.setAnswer} onSelect={gate.select} />
        <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => gate.setOpen(false)}>
                Отмена
            </Button>
            <Button type="button" onClick={gate.confirm} disabled={Boolean(gate.view.missingHint)}>
                Сформировать
            </Button>
        </DialogFooter>
    </GlassDialog>
);
