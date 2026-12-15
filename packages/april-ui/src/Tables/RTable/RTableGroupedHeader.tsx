'use client';
import { FC, Fragment } from 'react';
import { TableHead, TableRow } from '@workspace/ui/components/table';
import { RTableFirstHead } from './RTableFirstHead';
import { RTableHeaderCell } from './RTableHeaderCell';
import type { RTableHeaderRowProps } from './RTableHeaderRow';
import { placeColumnGroups } from './rtable-layout.util';
import type { RTableColumnGroup } from './rtable.types';

interface RTableGroupedHeaderProps extends RTableHeaderRowProps {
    /** Проверенные группы (resolveColumnGroups): покрывают все колонки. */
    groups: readonly RTableColumnGroup[];
}

/**
 * Двухуровневая шапка: в первой строке — подписи групп над их колонками,
 * во второй — сами колонки групп. Колонки вне группы и первая ячейка
 * занимают обе строки.
 */
export const RTableGroupedHeader: FC<RTableGroupedHeaderProps> = ({
    code,
    firstCellName,
    templateRow,
    groups,
    ...cellProps
}) => {
    const actions = templateRow?.actions ?? [];
    const placed = placeColumnGroups(groups);
    const cell = (index: number, rowSpan?: number) => {
        const action = actions[index];
        return action ? (
            <RTableHeaderCell
                key={`tooltip-rtable-head-${code}-column-${index}`}
                action={action}
                rowSpan={rowSpan}
                {...cellProps}
            />
        ) : null;
    };
    const indexes = (start: number, span: number): number[] =>
        Array.from({ length: span }, (_, offset) => start + offset);

    return (
        <>
            <TableRow>
                <RTableFirstHead
                    name={firstCellName}
                    className={cellProps.layout.firstHead}
                    rowSpan={2}
                />
                {placed.map(({ group, start }) =>
                    group.label === null ? (
                        <Fragment
                            key={`rtable-group-${code}-${group.key}-${start}`}
                        >
                            {indexes(start, group.span).map(index =>
                                cell(index, 2),
                            )}
                        </Fragment>
                    ) : (
                        <TableHead
                            key={`rtable-group-${code}-${group.key}-${start}`}
                            colSpan={group.span}
                            scope="colgroup"
                            className={cellProps.layout.groupHead}
                        >
                            {group.label}
                        </TableHead>
                    ),
                )}
            </TableRow>
            <TableRow>
                {placed.flatMap(({ group, start }) =>
                    group.label === null
                        ? []
                        : indexes(start, group.span).map(index => cell(index)),
                )}
            </TableRow>
        </>
    );
};
