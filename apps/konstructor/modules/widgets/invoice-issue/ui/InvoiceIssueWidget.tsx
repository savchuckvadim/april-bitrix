'use client';

import { useState } from 'react';
import { InvoiceIssueProvider } from '@/modules/features/invoice-issue/form';
import { InvoiceIssueScreen } from './InvoiceIssueScreen';

/**
 * Форма «Выставить счёт» (маршрут /invoices/new): состояние формы одно на экран.
 * «Выставить ещё» пересоздаёт его: новая базовая сборка, чистые отметки.
 */
export const InvoiceIssueWidget = () => {
    const [session, setSession] = useState(0);

    return (
        <InvoiceIssueProvider key={session} onAgain={() => setSession(current => current + 1)}>
            <InvoiceIssueScreen />
        </InvoiceIssueProvider>
    );
};
