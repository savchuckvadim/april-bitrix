'use client';

import { FilePlus2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { CurrentPeriodDialog } from '@/modules/features/service-period';
import { useJournalIssueButton } from '../hooks/use-journal-issue-button';

/** Вход в форму «Выставить счёт»: вкладка «Счета», форма вернёт в неё с её шагом. */
export const InvoiceIssueButton = () => {
    const button = useJournalIssueButton();
    if (!button.isVisible) return null;

    return (
        <>
            <Button onClick={button.open}>
                <FilePlus2 aria-hidden />
                Выставить счёт
            </Button>
            <CurrentPeriodDialog dialog={button.periodDialog} />
        </>
    );
};
