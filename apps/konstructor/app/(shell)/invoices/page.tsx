'use client';

import dynamic from 'next/dynamic';
// глубокий импорт: в чанк страницы идёт только каркас, не весь виджет
import { InvoicesSkeleton } from '@/modules/widgets/invoices/ui/InvoicesSkeleton';

// страница вкладки живёт в своём чанке: на старте приложения её кода нет
const InvoicesPage = dynamic(
    () => import('@/modules/pages/invoices/InvoicesPage').then(module => module.InvoicesPage),
    { ssr: false, loading: () => <InvoicesSkeleton /> },
);

/** Счета сделки: все выданные счета по вариантам комплекта. */
export default function InvoicesRoute() {
    return <InvoicesPage />;
}
