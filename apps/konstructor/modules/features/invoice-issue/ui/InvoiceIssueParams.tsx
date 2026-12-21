'use client';

import { ProviderSelect } from '@/modules/features/provider-select';
import { InvoiceIssueRegionField } from './InvoiceIssueRegionField';

/** Параметры сборки над наборами: регион (пока пуст) и поставщик. */
export const InvoiceIssueParams = () => (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-3">
        <InvoiceIssueRegionField />
        <ProviderSelect />
    </div>
);
