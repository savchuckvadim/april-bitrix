'use client';

import { Select, SelectTrigger, SelectValue } from '@workspace/ui/components/select';
import { TruncatedSelectContent, TruncatedSelectItem } from '@/modules/shared';
import { ALL_PROVIDERS, type InvoiceProviderOption } from '../lib/invoice-provider.util';

export interface InvoicesProviderFilterProps {
    value: string;
    options: InvoiceProviderOption[];
    onChange: (value: string) => void;
}

/**
 * Фильтр счетов по поставщику: «Все поставщики» или один из тех, на кого
 * выставлены счета. Длинное название — многоточием, полное — в подсказке.
 */
export const InvoicesProviderFilter = ({ value, options, onChange }: InvoicesProviderFilterProps) => (
    <Select value={value} onValueChange={onChange}>
        <SelectTrigger size="sm" aria-label="Поставщик счетов" className="w-56 min-w-0">
            <SelectValue className="min-w-0" />
        </SelectTrigger>
        <TruncatedSelectContent>
            <TruncatedSelectItem value={ALL_PROVIDERS} label="Все поставщики" />
            {options.map(option => (
                <TruncatedSelectItem key={option.key} value={option.key} label={option.label} />
            ))}
        </TruncatedSelectContent>
    </Select>
);
