'use client';

import { useState } from 'react';
import { InvoiceIssueProvider, type InvoiceIssueMode } from '@/modules/features/invoice-issue/form';
import { InvoiceIssueScreen } from './InvoiceIssueScreen';

export interface InvoiceIssueWidgetProps {
    /** Счёт сделки (/invoices/new) или второй шаг экспресс-счёта (/express/invoice) */
    mode?: InvoiceIssueMode;
}

/**
 * Форма «Выставить счёт»: состояние формы одно на экран.
 * «Выставить ещё» пересоздаёт его: новая базовая сборка, чистые отметки.
 */
export const InvoiceIssueWidget = ({ mode = 'deal' }: InvoiceIssueWidgetProps) => {
    const [session, setSession] = useState(0);

    return (
        <InvoiceIssueProvider key={session} mode={mode} onAgain={() => setSession(current => current + 1)}>
            <InvoiceIssueScreen />
        </InvoiceIssueProvider>
    );
};
