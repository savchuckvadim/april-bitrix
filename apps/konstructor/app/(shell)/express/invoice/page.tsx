'use client';

import dynamic from 'next/dynamic';
// глубокий импорт: в чанк страницы идёт только каркас, не вся форма
import { PriceTableSkeleton } from '@/modules/widgets/price-table/ui/PriceTableSkeleton';

// та же форма, что у /invoices/new, в своём чанке: на старте приложения её кода нет
const ExpressInvoicePage = dynamic(
    () => import('@/modules/pages/express-invoice/ExpressInvoicePage').then(module => module.ExpressInvoicePage),
    { ssr: false, loading: () => <PriceTableSkeleton /> },
);

/** Экспресс-счёт, шаг 2: форма «Выставить счёт» новой сделки без сборки. */
export default function ExpressInvoiceRoute() {
    return <ExpressInvoicePage />;
}
