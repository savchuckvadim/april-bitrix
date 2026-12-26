'use client';

import { Button } from '@workspace/ui/components/button';
import { BlockerNote } from '@/modules/shared';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';
import { InvoiceIssueMainAction } from './InvoiceIssueMainAction';
import { InvoiceIssueNewVariantAction } from './InvoiceIssueNewVariantAction';

/**
 * Кнопки формы, причина блокировки и ошибка отправки. Главная кнопка стоит в
 * одном блоке с отметкой «Аннулировать прежний». Открытый вариант правили в
 * форме: главная — «Изменить текущий вариант и выставить», над ней строка о
 * неоплаченных счетах затронутых наборов; ниже — «Сохранить как новый вариант и
 * выставить» с подписью, что прежние счета остаются. «Отменить изменения» — последней.
 */
export const InvoiceIssueSubmit = () => {
    const issue = useInvoiceIssueContext();

    return (
        <div className="flex flex-col gap-3">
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
            <InvoiceIssueMainAction />
            <InvoiceIssueNewVariantAction />
            {issue.canRevert ? (
                <Button variant="ghost" className="w-full" disabled={issue.isSubmitting} onClick={issue.revert}>
                    Отменить изменения
                </Button>
            ) : null}
        </div>
    );
};
