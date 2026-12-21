'use client';

import type { ReactNode } from 'react';
import { useInvoiceIssue } from '../hooks/use-invoice-issue';
import { InvoiceIssueContext } from '../model/invoice-issue-context';

export interface InvoiceIssueProviderProps {
    /** «Выставить ещё»: форма открывается заново */
    onAgain: () => void;
    children: ReactNode;
}

/** Состояние формы «Выставить счёт» для всех её частей: одно на страницу. */
export const InvoiceIssueProvider = ({ onAgain, children }: InvoiceIssueProviderProps) => {
    const issue = useInvoiceIssue({ onAgain });
    return <InvoiceIssueContext.Provider value={issue}>{children}</InvoiceIssueContext.Provider>;
};
