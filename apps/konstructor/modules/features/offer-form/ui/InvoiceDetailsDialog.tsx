'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { RequisitesLink } from '@/modules/shared/ui/RequisitesLink/RequisitesLink';
import type { InvoiceAsideState } from '../hooks/use-invoice-aside';

export interface InvoiceDetailsDialogProps {
    invoice: InvoiceAsideState;
}

/**
 * Окно счёта: срок оплаты и номер (пишутся в сделку, когда уходите с поля) и,
 * если с ИНН клиента что-то не так, строка со ссылкой на реквизиты и галочка
 * «Разрешить счёт без ИНН».
 */
export const InvoiceDetailsDialog = ({ invoice }: InvoiceDetailsDialogProps) => (
    <GlassDialog
        open={invoice.dialogOpen}
        onOpenChange={invoice.setDialogOpen}
        size="xs"
        intensity="soft"
        cardClassName="gap-4"
    >
        <DialogHeader>
            <DialogTitle>Счёт</DialogTitle>
            <DialogDescription>Срок оплаты и номер запишутся в сделку. Пустой номер присвоит нумератор.</DialogDescription>
        </DialogHeader>
        {invoice.innNotice ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-warning">
                <span>{invoice.innNotice}</span>
                <RequisitesLink />
            </div>
        ) : null}
        {invoice.canAllowWithoutInn ? (
            <label className="flex items-start gap-2 text-sm">
                <Checkbox
                    className="mt-0.5"
                    checked={invoice.withoutInn}
                    onCheckedChange={checked => invoice.setWithoutInn(checked === true)}
                />
                <span className="flex flex-col gap-0.5">
                    Разрешить счёт без ИНН
                    <span className="text-xs text-muted-foreground">
                        Счёт сформируется, даже если ИНН в реквизитах нет или он с ошибкой. В счёт попадёт ИНН из
                        «Кому», если он там есть.
                    </span>
                </span>
            </label>
        ) : null}
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <Label htmlFor="offer-invoice-date">Оплатить счёт до</Label>
                <Input
                    id="offer-invoice-date"
                    type="date"
                    value={invoice.invoiceDate}
                    onChange={event => invoice.setDate(event.target.value)}
                    onBlur={invoice.saveDate}
                />
            </div>
            <div className="flex flex-col gap-1">
                <Label htmlFor="offer-invoice-number">Номер счёта</Label>
                <Input
                    id="offer-invoice-number"
                    value={invoice.invoiceNumber}
                    placeholder="присвоит нумератор"
                    onChange={event => invoice.setNumber(event.target.value)}
                    onBlur={invoice.saveNumber}
                />
                {invoice.numberHint ? <p className="text-xs text-muted-foreground">{invoice.numberHint}</p> : null}
            </div>
            {invoice.saveError ? <p className="text-xs text-destructive">{invoice.saveError}</p> : null}
        </div>
        <DialogFooter>
            <Button type="button" onClick={() => invoice.setDialogOpen(false)}>
                Готово
            </Button>
        </DialogFooter>
    </GlassDialog>
);
