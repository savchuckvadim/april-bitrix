'use client';

import { FilePlus2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useInvoiceIssueButton } from '../hooks/use-invoice-issue-button';

/** Вход в форму «Выставить счёт»: вкладка «Счета». */
export const InvoiceIssueButton = () => {
    const button = useInvoiceIssueButton();
    if (!button.isVisible) return null;

    return (
        <Button onClick={button.open}>
            <FilePlus2 aria-hidden />
            Выставить счёт
        </Button>
    );
};
