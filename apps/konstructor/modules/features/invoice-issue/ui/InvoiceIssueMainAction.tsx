'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';
import { InvoiceIssueCancelOld } from './InvoiceIssueCancelOld';

/**
 * Главная кнопка вместе с отметкой «Аннулировать прежний»: отметка действует
 * только для неё, поэтому стоит в одном блоке с ней.
 */
export const InvoiceIssueMainAction = () => {
    const issue = useInvoiceIssueContext();
    const isDisabled = Boolean(issue.blocker) || issue.isSubmitting;

    return (
        <div className="flex flex-col gap-2">
            <InvoiceIssueCancelOld />
            <Button className="w-full" disabled={isDisabled} onClick={issue.submit}>
                {issue.isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
                {issue.isSubmitting ? issue.submittingLabel : issue.submitLabel}
            </Button>
        </div>
    );
};
