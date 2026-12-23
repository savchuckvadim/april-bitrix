'use client';

import { SelectItem } from '@workspace/ui/components/select';

export interface TruncatedSelectItemProps {
    value: string;
    label: string;
    disabled?: boolean;
}

/**
 * Пункт выпадающего списка с длинным названием: не влезает — обрезается
 * многоточием, полное название в подсказке при наведении. Выбранный пункт так
 * же выглядит в поле (SelectValue без детей показывает текст пункта); полю
 * нужен `min-w-0` у SelectValue, чтобы обрезка сработала и там.
 */
export const TruncatedSelectItem = ({ value, label, disabled }: TruncatedSelectItemProps) => (
    <SelectItem value={value} disabled={disabled} className="*:[span]:last:min-w-0">
        <span className="block min-w-0 truncate" title={label}>
            {label}
        </span>
    </SelectItem>
);
