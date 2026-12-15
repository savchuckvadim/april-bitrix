'use client';
import { FC } from 'react';
import { TableHead } from '@workspace/ui/components/table';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@workspace/ui/components/tooltip';
import { cn } from '@workspace/ui/lib/utils';
import type { RTableLayoutClasses } from './rtable-layout.util';
import type { RTableAction, RTableLayoutProps } from './rtable.types';

interface RTableHeaderCellProps {
    /** Показатель первой строки — название, класс и пояснение колонки. */
    action: RTableAction;
    /** Подсказки к колонкам по коду показателя (или имени, если кода нет). */
    columnHints?: Map<string, string>;
    /** Клик по заголовку колонки (код показателя или имя). */
    onColumnClick?: (code: string) => void;
    layout: RTableLayoutClasses;
    renderColumnHeader?: RTableLayoutProps['renderColumnHeader'];
    /** Шапка колонки на две строки (колонка вне группы двухуровневой шапки). */
    rowSpan?: number;
}

/** Знак у колонки с подсказкой. */
const HINT_MARK = '*';

/**
 * Шапка одной колонки показателя. Длинное название обрезается «…» (или
 * переносится в компактной плотности), полное — в тултипе. Колонка с
 * подсказкой помечена звёздочкой, подсказка — второй строкой тултипа;
 * headerHint показателя — тоже второй строкой, но без звёздочки. С
 * onColumnClick заголовок — кнопка; headerClassName показателя — класс
 * ячейки. renderColumnHeader заменяет видимый текст (тултип прежний).
 */
export const RTableHeaderCell: FC<RTableHeaderCellProps> = ({
    action,
    columnHints,
    onColumnClick,
    layout,
    renderColumnHeader,
    rowSpan,
}) => {
    const key = action.code ?? action.name;
    const hint = columnHints?.get(key);
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <TableHead
                    className={cn(
                        'text-right bg-popover text-primary',
                        onColumnClick && 'cursor-pointer hover:underline',
                        layout.head,
                        action.headerClassName,
                    )}
                    rowSpan={rowSpan}
                    scope="col"
                    role={onColumnClick ? 'button' : undefined}
                    onClick={
                        onColumnClick ? () => onColumnClick(key) : undefined
                    }
                >
                    <span className="flex justify-end">
                        <span className={layout.headerText}>
                            {renderColumnHeader
                                ? renderColumnHeader(action)
                                : action.name}
                        </span>
                        {hint && <span aria-hidden>{HINT_MARK}</span>}
                    </span>
                </TableHead>
            </TooltipTrigger>
            <TooltipContent className="max-w-[320px] whitespace-pre-line text-xs">
                <div>{action.name}</div>
                {action.headerHint && (
                    <div className="opacity-80">{action.headerHint}</div>
                )}
                {hint && <div className="opacity-80">{hint}</div>}
            </TooltipContent>
        </Tooltip>
    );
};
