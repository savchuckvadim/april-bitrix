import type { ReactNode } from 'react';
import { ExpressFlowLayout } from '@/modules/app/ui/ExpressFlowLayout';

/** Экспресс-счёт новой сделки: степпер «Параметры → Счёт» над его экранами. */
export default function ExpressLayout({
    children,
}: Readonly<{
    children: ReactNode;
}>) {
    return <ExpressFlowLayout>{children}</ExpressFlowLayout>;
}
