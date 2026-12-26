'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockerNote } from '@/modules/shared';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * Главная кнопка формы, причина блокировки и ошибка отправки. Открытый вариант
 * правили в форме: главная — «Изменить текущий вариант и выставить»,
 * второстепенная — «Сохранить как новый вариант и выставить», над ними строка о
 * счетах варианта по прежней сборке. «Отменить изменения» — последней.
 */
export const InvoiceIssueSubmit = () => {
    const issue = useInvoiceIssueContext();
    const isDisabled = Boolean(issue.blocker) || issue.isSubmitting;

    return (
        <div className="flex flex-col gap-2">
            <BlockerNote reason={issue.blocker} needsRequisites={issue.needsRequisites} />
            {issue.error ? (
                <p role="alert" className="text-sm text-destructive">
                    {issue.error}
                </p>
            ) : null}
            {issue.variantWarning ? (
                <p role="status" className="text-xs text-warning">
                    {issue.variantWarning}
                </p>
            ) : null}
            <Button className="w-full" disabled={isDisabled} onClick={issue.submit}>
                {issue.isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
                {issue.isSubmitting ? issue.submittingLabel : issue.submitLabel}
            </Button>
            {issue.newVariant ? (
                <Button variant="outline" className="w-full" disabled={isDisabled} onClick={issue.newVariant.submit}>
                    {issue.newVariant.label}
                </Button>
            ) : null}
            {issue.canRevert ? (
                <Button variant="ghost" className="w-full" disabled={issue.isSubmitting} onClick={issue.revert}>
                    Отменить изменения
                </Button>
            ) : null}
        </div>
    );
};
