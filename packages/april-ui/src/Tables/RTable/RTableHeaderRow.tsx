'use client';
import { FC } from 'react';
import { TableRow } from '@workspace/ui/components/table';
import { RTableFirstHead } from './RTableFirstHead';
import { RTableHeaderCell } from './RTableHeaderCell';
import type { RTableLayoutClasses } from './rtable-layout.util';
import type { RTableLayoutProps, RTableRow } from './rtable.types';

export interface RTableHeaderRowProps {
    code: string;
    firstCellName: string;
    /** Первая строка данных — источник названий колонок. */
    templateRow: RTableRow | undefined;
    /** Подсказки к колонкам по коду показателя (или имени, если кода нет). */
    columnHints?: Map<string, string>;
    /** Клик по заголовку колонки (код показателя или имя). */
    onColumnClick?: (code: string) => void;
    layout: RTableLayoutClasses;
    renderColumnHeader?: RTableLayoutProps['renderColumnHeader'];
}

/** Однострочная шапка таблицы: первая колонка + показатели. */
export const RTableHeaderRow: FC<RTableHeaderRowProps> = ({
    code,
    firstCellName,
    templateRow,
    columnHints,
    onColumnClick,
    layout,
    renderColumnHeader,
}) => (
    <TableRow>
        <RTableFirstHead name={firstCellName} className={layout.firstHead} />
        {templateRow?.actions.map((action, i) => (
            <RTableHeaderCell
                key={`tooltip-rtable-head-${code}-column-${i}`}
                action={action}
                columnHints={columnHints}
                onColumnClick={onColumnClick}
                layout={layout}
                renderColumnHeader={renderColumnHeader}
            />
        ))}
    </TableRow>
);
