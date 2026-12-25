'use client';

import dynamic from 'next/dynamic';
// глубокий импорт: в чанк страницы идёт только каркас, не вся форма
import { PriceTableSkeleton } from '@/modules/widgets/price-table/ui/PriceTableSkeleton';

// тот же скелетон, что у таблицы цен на время подготовки сборки: на странице он один
// форма с рамкой шагов живёт в своём чанке: на старте приложения и во вкладке «Счета» её кода нет
const InvoiceIssueFlow = dynamic(
    () => import('@/modules/processes/konstructor/invoice-issue').then(module => module.InvoiceIssueFlow),
    { ssr: false, loading: () => <PriceTableSkeleton /> },
);

/** Выставить счёт: форма быстрого счёта и счёта по наборам варианта. */
export default function InvoiceIssueRoute() {
    return <InvoiceIssueFlow />;
}
