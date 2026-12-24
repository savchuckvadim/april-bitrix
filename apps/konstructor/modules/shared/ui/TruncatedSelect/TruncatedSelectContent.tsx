'use client';

import type { ReactNode } from 'react';
import { SelectContent } from '@workspace/ui/components/select';

export interface TruncatedSelectContentProps {
    children: ReactNode;
}

/**
 * Раскрытый список с ограниченной шириной: длинные названия пунктов
 * (TruncatedSelectItem) обрезаются многоточием и не растягивают список за
 * край окна: не шире 24rem и доступного места, но и не уже самого поля.
 */
export const TruncatedSelectContent = ({ children }: TruncatedSelectContentProps) => (
    <SelectContent className="max-w-[max(var(--radix-select-trigger-width),min(24rem,var(--radix-select-content-available-width)))]">
        {children}
    </SelectContent>
);
