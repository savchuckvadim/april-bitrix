'use client';
import { FC } from 'react';
import Link from 'next/link';
import { TableCell } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import { RTableRow } from './rtable.types';

interface RTableNameCellProps {
    row: RTableRow;
    /** Имя — ссылка на user-report (выкл. на публичных страницах). */
    withLink?: boolean;
    onClick?: (id: number) => void;
    /** Класс вида таблицы (закреплённый столбец, компактная плотность). */
    className?: string;
}

/** Ячейка имени: ссылка на страницу сотрудника либо onClick-текст. */
export const RTableNameCell: FC<RTableNameCellProps> = ({
    row,
    withLink,
    onClick,
    className,
}) => (
    <TableCell className={cn('font-medium', className)}>
        {withLink && row?.id ? (
            <Link
                href={`/report/user?userId=${row.id}`}
                className="text-primary hover:text-blue-700"
            >
                {row.name}
            </Link>
        ) : (
            <p onClick={() => row.id && onClick?.(row.id)}>{row.name}</p>
        )}
    </TableCell>
);
