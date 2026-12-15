'use client';
import { FC } from 'react';
import { TableHead } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';

interface RTableFirstHeadProps {
    name: string;
    className?: string;
}

/** Первая ячейка шапки («Менеджер»): ширина имени, фон шапки. */
export const RTableFirstHead: FC<RTableFirstHeadProps> = ({
    name,
    className,
}) => (
    <TableHead
        className={cn('w-[190px] bg-popover text-primary', className)}
        scope="col"
    >
        {name}
    </TableHead>
);
