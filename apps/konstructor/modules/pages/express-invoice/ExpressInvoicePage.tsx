'use client';

import { InvoiceIssueWidget } from '@/modules/widgets/invoice-issue';

/** Экспресс-счёт, шаг «Счёт» (маршрут /express/invoice): форма «Выставить счёт» новой сделки. */
export const ExpressInvoicePage = () => <InvoiceIssueWidget mode="express" />;
