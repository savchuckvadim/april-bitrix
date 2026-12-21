'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import { usePayLinkDialog } from '../../hooks/use-pay-link-dialog';
import type { PayLinkScreen } from '../../hooks/use-pay-link-screen';
import { PayLinkForm } from './PayLinkForm';
import { PayLinkResult } from './PayLinkResult';

export interface InvoicePayLinkDialogProps {
    invoice: DealInvoice;
    initialEmail: string;
    state: PayLinkScreen['state'];
    onSubmit: (email: string) => void;
    onClose: () => void;
}

/**
 * Окно «Ссылка на оплату»: у счёта без ссылки форма с e-mail, у счёта с
 * ссылкой сама ссылка (без запроса). Ошибка стоит рядом с кнопкой; при
 * отказе «сумма изменилась» прежняя ссылка остаётся на виду.
 */
export const InvoicePayLinkDialog = ({
    invoice,
    initialEmail,
    state,
    onSubmit,
    onClose,
}: InvoicePayLinkDialogProps) => {
    const dialog = usePayLinkDialog(invoice, initialEmail);
    const link = invoice.payLink;

    return (
        <GlassDialog
            open
            onOpenChange={next => (next ? undefined : onClose())}
            size="sm"
            intensity="soft"
            cardClassName="gap-4"
        >
            <DialogHeader>
                <DialogTitle>Ссылка на оплату счёта {invoice.number}</DialogTitle>
                <DialogDescription>Клиент платит по ссылке через СБП, чек придёт ему на почту.</DialogDescription>
            </DialogHeader>
            {link ? (
                <PayLinkResult
                    link={link}
                    warnings={state.warnings}
                    staleNote={dialog.staleNote}
                    driftText={dialog.driftText}
                />
            ) : (
                <PayLinkForm
                    email={dialog.email}
                    onEmailChange={dialog.setEmail}
                    emailValid={dialog.emailValid}
                    amountText={dialog.amountText}
                    submitting={state.submitting}
                    onSubmit={() => onSubmit(dialog.email)}
                />
            )}
            {state.error ? (
                <p role="alert" className="text-sm text-destructive">
                    {state.error.text}
                </p>
            ) : null}
            <DialogFooter>
                <Button variant="outline" onClick={onClose}>
                    Закрыть
                </Button>
            </DialogFooter>
        </GlassDialog>
    );
};
