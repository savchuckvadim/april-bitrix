'use client';

import { FilePlus2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useInvoiceIssueButton } from '../hooks/use-invoice-issue-button';

export interface InvoiceIssueButtonProps {
    variant?: 'default' | 'outline';
}

/** Вход в форму «Выставить счёт»: вкладка «Счета» и хаб документов. */
export const InvoiceIssueButton = ({ variant = 'default' }: InvoiceIssueButtonProps) => {
    const button = useInvoiceIssueButton();
    if (!button.isVisible) return null;

    return (
        <Button variant={variant} onClick={button.open}>
            <FilePlus2 aria-hidden />
            Выставить счёт
        </Button>
    );
};
