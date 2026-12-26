'use client';

import { Button } from '@workspace/ui/components/button';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * Вторая кнопка выбора — «Сохранить как новый вариант и выставить» — ниже
 * главного блока, с подписью: прежние счета варианта она не трогает.
 */
export const InvoiceIssueNewVariantAction = () => {
    const issue = useInvoiceIssueContext();
    if (!issue.newVariant) return null;
    const isDisabled = Boolean(issue.blocker) || issue.isSubmitting;

    return (
        <div className="flex flex-col gap-1">
            <Button variant="outline" className="w-full" disabled={isDisabled} onClick={issue.newVariant.submit}>
                {issue.newVariant.label}
            </Button>
            <p className="text-center text-xs text-muted-foreground">{issue.newVariant.note}</p>
        </div>
    );
};
