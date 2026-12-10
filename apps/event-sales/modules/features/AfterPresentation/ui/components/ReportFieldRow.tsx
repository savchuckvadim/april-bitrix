'use client';

import { FC, ReactNode } from 'react';
import { Label } from '@workspace/ui/components/label';
import { cn } from '@workspace/ui/lib/utils';
import { ReportFieldHint } from './ReportFieldHint';

interface ReportFieldRowProps {
    /** Короткая подпись поля (со звёздочкой у обязательного). */
    label: string;
    /** id поля — подпись становится его `<label>`; без него — текст группы. */
    htmlFor?: string;
    /** Строки подсказки «?» у подписи; пусто — без подсказки. */
    hint?: readonly string[];
    /** Обязательное не заполнено — подпись красная. */
    isMissing?: boolean;
    children: ReactNode;
    className?: string;
}

/**
 * Строка поля компактного отчёта: подпись СЛЕВА от поля на достаточной
 * ширине колонки (`@md` контейнера отчёта), на узкой — над полем.
 *
 * Ширина подписи одна на всю форму: поля левого и правого блоков встают
 * ровными столбцами, строки — друг напротив друга.
 */
export const ReportFieldRow: FC<ReportFieldRowProps> = ({
    label,
    htmlFor,
    hint = [],
    isMissing = false,
    children,
    className,
}) => {
    const labelClass = cn(
        'text-xs font-medium leading-tight',
        isMissing ? 'text-destructive' : 'text-foreground',
    );
    return (
        <div
            className={cn(
                'grid min-w-0 gap-1 @md:grid-cols-[8.5rem_minmax(0,1fr)] @md:items-start @md:gap-x-2',
                className,
            )}
        >
            <div className="flex min-w-0 items-start gap-1 @md:pt-2">
                {htmlFor ? (
                    <Label htmlFor={htmlFor} className={labelClass}>
                        {label}
                    </Label>
                ) : (
                    <span className={labelClass}>{label}</span>
                )}
                <ReportFieldHint label={label} lines={hint} />
            </div>
            <div className="min-w-0">{children}</div>
        </div>
    );
};
