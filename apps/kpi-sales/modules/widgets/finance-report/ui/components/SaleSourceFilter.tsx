'use client';

import React, { useMemo } from 'react';
import { MultiCombobox, type MultiComboboxOption } from '@workspace/april-ui';
import {
    SALE_SOURCE_TEXT,
    type SaleSourceFilterOption,
} from '@/modules/entities/finance';

interface SaleSourceFilterProps {
    options: SaleSourceFilterOption[];
    value: readonly string[];
    onChange: (value: string[]) => void;
}

/**
 * Фильтр «Источник продажи» закрытых продаж: несколько значений, «любой из
 * выбранных», плюс «Не указан». Подпись объясняет, почему сумма по
 * источникам может быть больше общей.
 */
export const SaleSourceFilter: React.FC<SaleSourceFilterProps> = ({
    options,
    value,
    onChange,
}) => {
    const items = useMemo<MultiComboboxOption[]>(
        () => options.map(option => ({ value: option.code, label: option.name })),
        [options],
    );

    return (
        <div
            className="flex items-center gap-1.5 text-xs"
            title={SALE_SOURCE_TEXT.captionHint}
        >
            <span className="text-muted-foreground">
                {SALE_SOURCE_TEXT.column}:
            </span>
            <MultiCombobox
                ariaLabel={SALE_SOURCE_TEXT.column}
                allLabel={SALE_SOURCE_TEXT.all}
                options={items}
                value={value}
                onChange={onChange}
                className="h-7 min-w-36 text-xs"
            />
            {value.length > 0 && (
                <span className="text-muted-foreground">
                    {SALE_SOURCE_TEXT.caption}
                </span>
            )}
        </div>
    );
};
