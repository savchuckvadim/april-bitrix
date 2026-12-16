'use client';
import { FC } from 'react';
import { RTableGroupRow } from './RTableGroupRow';
import { RTableHeaderRow, type RTableHeaderRowProps } from './RTableHeaderRow';
import type { RTableColumnGroup } from './rtable.types';

interface RTableGroupedHeaderProps extends RTableHeaderRowProps {
    /** Проверенные группы (resolveColumnGroups): покрывают все колонки. */
    groups: readonly RTableColumnGroup[];
}

/**
 * Двухуровневая шапка: верхняя строка — только подписи групп (над колонкой
 * вне группы — пустая клетка), нижняя — та же строка шапки, что у
 * однострочной таблицы: все подписи колонок, «Менеджер» и заливка колонок
 * на одной высоте. Ячеек на две строки нет, поэтому линия под строкой
 * групп идёт по всей ширине.
 */
export const RTableGroupedHeader: FC<RTableGroupedHeaderProps> = ({
    groups,
    ...rowProps
}) => (
    <>
        <RTableGroupRow
            code={rowProps.code}
            groups={groups}
            columnCount={rowProps.templateRow?.actions.length ?? 0}
            layout={rowProps.layout}
        />
        <RTableHeaderRow {...rowProps} />
    </>
);
