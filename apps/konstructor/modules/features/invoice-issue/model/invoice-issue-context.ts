'use client';

import { createContext, useContext } from 'react';
import type { InvoiceIssue } from '../hooks/use-invoice-issue';

export const InvoiceIssueContext = createContext<InvoiceIssue | null>(null);

/** Состояние формы для её частей; вне провайдера хук не работает. */
export const useInvoiceIssueContext = (): InvoiceIssue => {
    const issue = useContext(InvoiceIssueContext);
    if (!issue) throw new Error('useInvoiceIssueContext: нужен InvoiceIssueProvider');
    return issue;
};
