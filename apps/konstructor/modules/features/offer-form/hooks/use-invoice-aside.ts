'use client';

import { useState } from 'react';
import type { OfferInvoiceAnswer } from '@/modules/entities/offer-document';
import { invoiceSummaryLine } from '../lib/invoice-summary.util';
import { useOfferInvoice } from './use-offer-invoice';

/**
 * Счёт в «Сборке»: галочки счёта стоят над кнопкой «Сформировать», детали
 * (срок оплаты, номер, ИНН) — в окне. Окно открывается само, когда галочку
 * ставят, и по «изменить» у строки счёта.
 */
export const useInvoiceAside = () => {
    const invoice = useOfferInvoice();
    const [dialogOpen, setDialogOpen] = useState(false);

    return {
        ...invoice,
        summary: invoice.detailsVisible ? invoiceSummaryLine(invoice) : null,
        dialogOpen,
        setDialogOpen,
        openDialog: () => setDialogOpen(true),
        toggleAnswer: (answer: OfferInvoiceAnswer, value: boolean) => {
            invoice.setAnswer(answer, value);
            if (value) setDialogOpen(true);
        },
    };
};

export type InvoiceAsideState = ReturnType<typeof useInvoiceAside>;
