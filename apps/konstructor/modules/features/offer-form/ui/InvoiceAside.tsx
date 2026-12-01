'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import { useInvoiceAside } from '../hooks/use-invoice-aside';
import { InvoiceDetailsDialog } from './InvoiceDetailsDialog';
import { PresentationQuestion } from './PresentationQuestion';

/**
 * Счёт и презентация в «Сборке» над кнопкой «Сформировать»: «Сделать счёт»,
 * «Сделать счета для всех товаров» (при наборах для сравнения), строка счёта с
 * «изменить» и вопрос «Документы в продолжение презентации?». Срок оплаты и
 * номер — в окне, которое открывается само, когда ставят галочку счёта.
 * Чего не хватает ИНН, написано в окне и в плашке под кнопкой (BlockerNote).
 */
export const InvoiceAside = () => {
    const invoice = useInvoiceAside();

    return (
        <div className="flex flex-col gap-2 border-t pt-3">
            {invoice.answers.map(item => (
                <label key={item.answer} className="flex items-center gap-2 text-sm">
                    <Checkbox
                        checked={item.value}
                        onCheckedChange={checked => invoice.toggleAnswer(item.answer, checked === true)}
                    />
                    {item.title}
                </label>
            ))}
            {invoice.summary ? (
                <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                    <span>{invoice.summary}</span>
                    <button
                        type="button"
                        onClick={invoice.openDialog}
                        className="text-primary underline-offset-2 hover:underline"
                    >
                        изменить
                    </button>
                </div>
            ) : null}
            <PresentationQuestion />
            <InvoiceDetailsDialog invoice={invoice} />
        </div>
    );
};
