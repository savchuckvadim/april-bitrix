'use client';

import { Button } from '@workspace/ui/components/button';
import { PlainDialog } from '@/modules/shared/ui/PlainDialog/PlainDialog';
import type { PresentationGateState } from '../hooks/use-presentation-gate';
import { PresentationQuestion } from './PresentationQuestion';

export interface PresentationGateDialogProps {
    gate: PresentationGateState;
}

/** Окно перед формированием КП: документы идут в продолжение презентации или нет. */
export const PresentationGateDialog = ({ gate }: PresentationGateDialogProps) => (
    <PlainDialog
        open={gate.open}
        onOpenChange={gate.setOpen}
        title="Документы в продолжение презентации?"
        description="У сделки есть презентации. Ответ уйдёт вместе с КП в поток продаж."
        footer={
            <>
                <Button type="button" variant="outline" onClick={() => gate.setOpen(false)}>
                    Отмена
                </Button>
                <Button type="button" onClick={gate.confirm} disabled={Boolean(gate.view.missingHint)}>
                    Сформировать
                </Button>
            </>
        }
    >
        <PresentationQuestion view={gate.view} onAnswer={gate.setAnswer} onSelect={gate.select} />
    </PlainDialog>
);
