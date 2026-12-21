import type { DealInvoice, DealInvoiceAction } from '@/modules/entities/deal-invoice';

/** Действия, которые просят подтверждения: «Вернуть в работу» ничего не теряет и идёт сразу. */
export type ConfirmableInvoiceAction = 'cancel' | 'remove';

export interface InvoiceConfirm {
    action: ConfirmableInvoiceAction;
    invoice: DealInvoice;
}

export interface InvoiceConfirmText {
    title: string;
    description: string;
    confirmLabel: string;
    /** Необратимое действие: кнопка красная. */
    destructive: boolean;
}

/** Что делать с запросом менеджера: выполнить сразу или сначала спросить. */
export type InvoiceRequestPlan =
    | { type: 'run'; action: DealInvoiceAction; invoice: DealInvoice }
    | { type: 'confirm'; confirm: InvoiceConfirm };

/** «Вернуть в работу» ничего не теряет и идёт сразу, аннулирование и удаление ждут подтверждения. */
export const planInvoiceRequest = (
    action: DealInvoiceAction,
    invoice: DealInvoice,
): InvoiceRequestPlan =>
    action === 'restore'
        ? { type: 'run', action, invoice }
        : { type: 'confirm', confirm: { action, invoice } };

/** Текст окна подтверждения. */
export const invoiceConfirmText = ({ action, invoice }: InvoiceConfirm): InvoiceConfirmText => {
    if (action === 'cancel') {
        return {
            title: `Аннулировать счёт ${invoice.number}?`,
            description: [
                'Счёт останется в списке со статусом «Аннулирован». Оплаты из 1С к нему больше не привяжутся. Вернуть счёт в работу можно из списка.',
                invoice.payLink
                    ? 'По счёту выдана ссылка на оплату: она продолжит работать после аннулирования, предупредите клиента.'
                    : '',
            ]
                .filter(Boolean)
                .join(' '),
            confirmLabel: 'Аннулировать',
            destructive: false,
        };
    }
    return {
        title: `Удалить счёт ${invoice.number}?`,
        description:
            'Счёт удалится без следа: из списка и из журнала, файл счёта будет помечен удалённым на Диске. Вернуть его будет нельзя.',
        confirmLabel: 'Удалить',
        destructive: true,
    };
};
