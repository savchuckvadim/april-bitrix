'use client';

import { MicroSkeleton } from '@workspace/april-ui/feedback';

const ROWS = [0, 1, 2] as const;

/** Каркас вкладки «Счета», пока грузится страница и список: итог и три строки. */
export const InvoicesSkeleton = () => (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Загрузка счетов">
        <MicroSkeleton className="h-6 w-40" />
        <MicroSkeleton className="h-16 w-full rounded-lg" />
        <div className="flex flex-col gap-2">
            {ROWS.map(row => (
                <MicroSkeleton key={row} className="h-16 w-full rounded-lg" />
            ))}
        </div>
    </div>
);
