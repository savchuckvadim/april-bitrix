'use client';

import { Select, SelectTrigger, SelectValue } from '@workspace/ui/components/select';
import { TruncatedSelectContent, TruncatedSelectItem } from '@/modules/shared';

export interface RequisiteSelectProps {
    items: Array<{ id: string; title: string }>;
    currentId: string | null;
    placeholder: string;
    disabled?: boolean;
    onSelect: (id: string) => void;
}

/**
 * Сохранённые реквизиты типа клиента; текущий — выбранный. Длинное название
 * обрезается многоточием и в поле, и в списке; полное — в подсказке.
 */
export const RequisiteSelect = ({
    items,
    currentId,
    placeholder,
    disabled,
    onSelect,
}: RequisiteSelectProps) => (
    <Select value={currentId ?? ''} onValueChange={onSelect} disabled={disabled || !items.length}>
        <SelectTrigger className="min-w-64 max-w-full sm:max-w-md">
            <SelectValue className="min-w-0" placeholder={placeholder} />
        </SelectTrigger>
        <TruncatedSelectContent>
            {items.map(item => (
                <TruncatedSelectItem key={item.id} value={item.id} label={item.title} />
            ))}
        </TruncatedSelectContent>
    </Select>
);
