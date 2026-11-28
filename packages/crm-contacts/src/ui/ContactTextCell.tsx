'use client';

import type { ReactNode } from 'react';
import { BlurCommitInput } from '@workspace/april-ui/fields';
import { cn } from '@workspace/ui/lib/utils';
import { useContactCell } from '../hooks/use-contact-cell';

export interface ContactTextCellProps {
    value: string;
    ariaLabel: string;
    placeholder?: string;
    /** Проверка непустого значения; не прошло, значение остаётся в поле с пометкой. */
    isValid?: (value: string) => boolean;
    onCommit: (value: string) => void;
    /** Подпись справа от поля: «ещё 2». */
    extra?: ReactNode;
    inputMode?: 'text' | 'tel' | 'email';
    className?: string;
}

/** Ячейка таблицы с правкой на месте: значение фиксируется по blur. */
export const ContactTextCell = ({
    value,
    ariaLabel,
    placeholder,
    isValid,
    onCommit,
    extra,
    inputMode,
    className,
}: ContactTextCellProps) => {
    const cell = useContactCell({ isValid, onCommit });

    return (
        <div className="flex items-center gap-1.5">
            <BlurCommitInput
                value={value}
                onCommit={cell.commit}
                aria-label={ariaLabel}
                aria-invalid={cell.rejected || undefined}
                placeholder={placeholder}
                inputMode={inputMode}
                className={cn('h-7 min-w-24 px-2 text-xs', className)}
            />
            {extra}
        </div>
    );
};
