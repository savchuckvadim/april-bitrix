'use client';
import { FC } from 'react';
import { TableHeader } from '@workspace/ui/components/table';
import { RTableGroupedHeader } from './RTableGroupedHeader';
import { RTableHeaderRow, type RTableHeaderRowProps } from './RTableHeaderRow';
import { resolveColumnGroups } from './rtable-layout.util';
import type { RTableColumnGroup } from './rtable.types';

export interface RTableHeadProps extends RTableHeaderRowProps {
    /** Группы колонок; неверные или без подписей — однострочная шапка. */
    columnGroups?: readonly RTableColumnGroup[];
}

/**
 * Шапка таблицы показателей целиком: однострочная или двухуровневая с
 * подписями групп. Общая для RTable и итоговых таблиц приложений, чтобы
 * у итога были те же группы, короткие названия и иконки.
 */
export const RTableHead: FC<RTableHeadProps> = ({ columnGroups, ...props }) => {
    const groups = resolveColumnGroups(
        columnGroups,
        props.templateRow?.actions.length ?? 0,
    );
    return (
        <TableHeader className={props.layout.header}>
            {groups ? (
                <RTableGroupedHeader {...props} groups={groups} />
            ) : (
                <RTableHeaderRow {...props} />
            )}
        </TableHeader>
    );
};
