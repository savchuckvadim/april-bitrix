'use client';

import { Screen } from '@/modules/shared';
import { InvoicesWidget } from '@/modules/widgets/invoices';

/** Страница «Счета» (маршрут /invoices): все счета сделки по вариантам комплекта. */
export const InvoicesPage = () => (
    <Screen>
        <InvoicesWidget />
    </Screen>
);
