'use client';
import { FC } from 'react';
import { TableHead, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import {
    groupEdgeClasses,
    placeColumnGroups,
    type RTableLayoutClasses,
} from './rtable-layout.util';
import type { RTableColumnGroup } from './rtable.types';

interface RTableGroupRowProps {
    code: string;
    /** Проверенные группы (resolveColumnGroups): покрывают все колонки. */
    groups: readonly RTableColumnGroup[];
    /** Число колонок показателей — для разделителя у последней группы. */
    columnCount: number;
    layout: RTableLayoutClasses;
}

/**
 * Верхняя строка двухуровневой шапки: подписи групп над их колонками.
 * Над первым столбцом и над колонками вне группы — пустые клетки фона
 * таблицы (без заливки колонок). Разделитель слева у группы — не у первой
 * колонки: там уже линия закреплённого столбца, иначе линия двойная.
 */
export const RTableGroupRow: FC<RTableGroupRowProps> = ({
    code,
    groups,
    columnCount,
    layout,
}) => (
    <TableRow>
        <TableHead aria-hidden className={cn('bg-popover', layout.firstHead)} />
        {placeColumnGroups(groups).map(placed => {
            const { group, start } = placed;
            const key = `rtable-group-${code}-${group.key}-${start}`;
            return group.label === null ? (
                <TableHead
                    key={key}
                    colSpan={group.span}
                    aria-hidden
                    className={layout.groupHead}
                />
            ) : (
                <TableHead
                    key={key}
                    colSpan={group.span}
                    scope="colgroup"
                    className={cn(
                        layout.groupHead,
                        groupEdgeClasses(placed, columnCount),
                    )}
                >
                    {group.label}
                </TableHead>
            );
        })}
    </TableRow>
);
