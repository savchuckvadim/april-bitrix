'use client';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import { SupplyFieldLabel } from './SupplyFieldLabel';

export interface SupplySelectFieldProps {
    id: string;
    label: string;
    required?: boolean;
    /** Значение сейчас записывается */
    saving?: boolean;
    disabled?: boolean;
    /** Код выбранного варианта; пусто — не выбран */
    value: string;
    placeholder?: string;
    options: readonly { code: string; name: string }[];
    onSelect: (optionCode: string) => void;
}

/** Поле отчёта с выбором из списка: подпись и варианты. */
export const SupplySelectField = ({
    id,
    label,
    required,
    saving,
    disabled,
    value,
    placeholder = 'Выберите',
    options,
    onSelect,
}: SupplySelectFieldProps) => (
    <div className="flex flex-col gap-1">
        <SupplyFieldLabel htmlFor={id} required={required} saving={saving}>
            {label}
        </SupplyFieldLabel>
        <Select value={value} onValueChange={onSelect} disabled={disabled}>
            <SelectTrigger id={id}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                {options.map(option => (
                    <SelectItem key={option.code} value={option.code}>
                        {option.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    </div>
);
