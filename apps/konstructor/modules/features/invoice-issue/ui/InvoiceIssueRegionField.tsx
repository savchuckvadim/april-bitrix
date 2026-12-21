'use client';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import { useInvoiceRegion } from '../hooks/use-invoice-region';

/** Регион клиента: цены и региональный инфоблок считаются по нему; остаётся редактируемым. */
export const InvoiceIssueRegionField = () => {
    const region = useInvoiceRegion();

    return (
        <div className="flex items-center gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">Регион клиента</span>
            <Select value={region.regionCode ?? undefined} onValueChange={region.setRegion}>
                <SelectTrigger size="sm" className="w-full min-w-0" aria-label="Регион клиента">
                    <SelectValue placeholder="Выберите регион" />
                </SelectTrigger>
                <SelectContent>
                    {region.regions.map(item => (
                        <SelectItem key={item.code} value={item.code}>
                            {item.title}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
};
