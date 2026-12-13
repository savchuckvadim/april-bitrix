'use client';

import { Button } from '@workspace/ui/components/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import { useOnecResolveDialog } from '../../lib/hooks';
import type { OnecPayment } from '../../model';
import { OnecResolveLine } from '../OnecResolveLine';

export interface OnecResolveDialogProps {
    portalId: number;
    payment: OnecPayment;
    onClose: () => void;
}

/**
 * Ручная привязка спорной оплаты: выбрать один или несколько счетов из
 * кандидатов и сумму на каждый. Монтировать с `key={operationId}` — черновик
 * принадлежит одной операции. Закрывается по успешному ответу бэка.
 */
export const OnecResolveDialog = ({ portalId, payment, onClose }: OnecResolveDialogProps) => {
    const dialog = useOnecResolveDialog(portalId, payment, onClose);

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{TEXT.resolveTitle}</DialogTitle>
                    <DialogDescription>{dialog.head}</DialogDescription>
                </DialogHeader>

                <p className="text-xs text-muted-foreground">{TEXT.resolveHint}</p>

                <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto pr-1">
                    {dialog.lines.map(line => (
                        <OnecResolveLine
                            key={line.id}
                            line={line}
                            disabled={dialog.isSubmitting}
                            onToggle={dialog.toggle}
                            onSumChange={dialog.changeSum}
                        />
                    ))}
                </ul>

                <div className="flex flex-col gap-0.5 text-sm">
                    <span className="tabular-nums">{dialog.distributed}</span>
                    {dialog.balance && <span className="text-xs text-warning">{dialog.balance}</span>}
                    {dialog.problem && <span className="text-xs text-destructive">{dialog.problem}</span>}
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} disabled={dialog.isSubmitting}>
                        {TEXT.cancel}
                    </Button>
                    <Button type="button" onClick={dialog.submit} disabled={!dialog.canSubmit}>
                        {dialog.isSubmitting ? TEXT.submitting : TEXT.submit}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
