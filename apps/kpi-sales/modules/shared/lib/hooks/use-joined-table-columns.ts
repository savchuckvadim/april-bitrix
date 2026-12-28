'use client';

import { useMemo } from 'react';
import type {
    TableRowsDecorator,
    TableTotalsDecorator,
} from '../table-decorators';

/** Дополнение таблицы колонками: строки и итоговая таблица. */
export interface TableColumnsDecorator {
    applyToRows: TableRowsDecorator;
    applyToTotals: TableTotalsDecorator;
}

/**
 * Два дополнения таблицы одно за другим: сначала first, затем second (он
 * видит уже добавленные колонки — так план встаёт к колонке эфирного
 * времени). Нет обоих — undefined, таблица без дополнений.
 */
export const useJoinedTableColumns = (
    first: TableColumnsDecorator | undefined,
    second: TableColumnsDecorator | undefined,
): TableColumnsDecorator | undefined =>
    useMemo(() => {
        if (!first || !second) return first ?? second;
        return {
            applyToRows: rows => second.applyToRows(first.applyToRows(rows)),
            applyToTotals: (columns, userIds) =>
                second.applyToTotals(first.applyToTotals(columns, userIds), userIds),
        };
    }, [first, second]);
