'use client';
import { FC } from 'react';
import { TableHead } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';

interface RTableFirstHeadProps {
    name: string;
    className?: string;
    /** На две строки — у двухуровневой шапки. */
    rowSpan?: number;
}

/** Первая ячейка шапки («Менеджер»): ширина имени, фон шапки. */
export const RTableFirstHead: FC<RTableFirstHeadProps> = ({
    name,
    className,
    rowSpan,
}) => (
    <TableHead
        className={cn('w-[190px] bg-popover text-primary', className)}
        rowSpan={rowSpan}
        scope="col"
    >
        {name}
    </TableHead>
);
