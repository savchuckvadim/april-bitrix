'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * «Аннулировать прежний неоплаченный счёт»: показывается, когда у отмеченных
 * наборов есть такие счета; номера и названия наборов названы, чтобы менеджер
 * видел, что уйдёт.
 */
export const InvoiceIssueCancelOld = () => {
    const { cancel } = useInvoiceIssueContext();
    if (!cancel.isVisible) return null;

    return (
        <label className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox
                className="mt-0.5"
                checked={cancel.checked}
                onCheckedChange={next => cancel.toggle(next === true)}
            />
            <span>
                {cancel.title}
                <span className="block text-xs text-muted-foreground">{cancel.details}</span>
            </span>
        </label>
    );
};
