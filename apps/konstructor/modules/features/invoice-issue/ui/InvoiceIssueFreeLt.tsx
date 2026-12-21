'use client';

import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Под основным набором: что из Legal Tech входит в комплект бесплатно. */
export const InvoiceIssueFreeLt = () => {
    const issue = useInvoiceIssueContext();
    if (!issue.freeLt) return null;

    return <p className="px-1 text-xs text-muted-foreground">{issue.freeLt}</p>;
};
