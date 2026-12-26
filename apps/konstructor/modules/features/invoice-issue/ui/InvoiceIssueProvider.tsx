'use client';

import type { ReactNode } from 'react';
import { useInvoiceIssue } from '../hooks/use-invoice-issue';
import { InvoiceIssueContext } from '../model/invoice-issue-context';
import type { InvoiceIssueMode } from '../model/invoice-issue-mode';

export interface InvoiceIssueProviderProps {
    /** «Выставить ещё»: форма открывается заново */
    onAgain: () => void;
    /** Счёт сделки или второй шаг экспресс-счёта */
    mode: InvoiceIssueMode;
    children: ReactNode;
}

/** Состояние формы «Выставить счёт» для всех её частей: одно на страницу. */
export const InvoiceIssueProvider = ({ onAgain, mode, children }: InvoiceIssueProviderProps) => {
    const issue = useInvoiceIssue({ onAgain, mode });
    return <InvoiceIssueContext.Provider value={issue}>{children}</InvoiceIssueContext.Provider>;
};
