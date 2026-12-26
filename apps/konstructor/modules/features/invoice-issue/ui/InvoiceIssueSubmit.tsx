'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockerNote } from '@/modules/shared';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Главная кнопка формы, «Отменить изменения», причина блокировки и ошибка отправки. */
export const InvoiceIssueSubmit = () => {
    const issue = useInvoiceIssueContext();

    return (
        <div className="flex flex-col gap-2">
            <BlockerNote reason={issue.blocker} needsRequisites={issue.needsRequisites} />
            {issue.error ? (
                <p role="alert" className="text-sm text-destructive">
                    {issue.error}
                </p>
            ) : null}
            <Button className="w-full" disabled={Boolean(issue.blocker) || issue.isSubmitting} onClick={issue.submit}>
                {issue.isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
                {issue.isSubmitting ? issue.submittingLabel : issue.submitLabel}
            </Button>
            {issue.canRevert ? (
                <Button variant="ghost" className="w-full" disabled={issue.isSubmitting} onClick={issue.revert}>
                    Отменить изменения
                </Button>
            ) : null}
        </div>
    );
};
