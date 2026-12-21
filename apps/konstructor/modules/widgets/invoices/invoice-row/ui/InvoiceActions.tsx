'use client';

import { Ban, ExternalLink, Link2, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { DealInvoice, PayLinkRowView } from '@/modules/entities/deal-invoice';

export interface InvoiceActionsProps {
    invoice: DealInvoice;
    fileUrl: string | null;
    /** Кнопка ссылки на оплату; `none` — кнопки нет. */
    payLink: PayLinkRowView;
    /** Над счётом сейчас идёт действие. */
    busy: boolean;
    /** Действия доступны: известен сотрудник, от чьего имени они делаются. */
    canAct: boolean;
    /** Почему действия недоступны (когда `canAct` ложно): показывается подсказкой. */
    disabledHint: string | null;
    onCancel: (invoice: DealInvoice) => void;
    onRestore: (invoice: DealInvoice) => void;
    onRemove: (invoice: DealInvoice) => void;
    onPayLink: (invoice: DealInvoice) => void;
}

/** Действия над счётом по флагам бэка: открыть файл, аннулировать, вернуть, удалить. */
export const InvoiceActions = ({
    invoice,
    fileUrl,
    payLink,
    busy,
    canAct,
    disabledHint,
    onCancel,
    onRestore,
    onRemove,
    onPayLink,
}: InvoiceActionsProps) => {
    const disabled = busy || !canAct;
    return (
        <div
            className="flex flex-wrap items-center justify-end gap-1.5"
            title={canAct ? undefined : (disabledHint ?? undefined)}
        >
            {fileUrl ? (
                <Button asChild variant="outline" size="sm">
                    <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink aria-hidden />
                        Открыть
                    </a>
                </Button>
            ) : null}
            {payLink.kind !== 'none' ? (
                <Button variant="outline" size="sm" disabled={busy} onClick={() => onPayLink(invoice)}>
                    <Link2 aria-hidden />
                    {payLink.buttonLabel}
                </Button>
            ) : null}
            {invoice.canCancel ? (
                <Button variant="ghost" size="sm" disabled={disabled} onClick={() => onCancel(invoice)}>
                    <Ban aria-hidden />
                    Аннулировать
                </Button>
            ) : null}
            {invoice.canRestore ? (
                <Button variant="ghost" size="sm" disabled={disabled} onClick={() => onRestore(invoice)}>
                    <RotateCcw aria-hidden />
                    Вернуть в работу
                </Button>
            ) : null}
            {/* со ссылкой на оплату счёт удалить нельзя: только аннулировать */}
            {invoice.canRemove && !invoice.payLink ? (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    className="text-destructive hover:text-destructive"
                    onClick={() => onRemove(invoice)}
                >
                    <Trash2 aria-hidden />
                    Удалить
                </Button>
            ) : null}
        </div>
    );
};
