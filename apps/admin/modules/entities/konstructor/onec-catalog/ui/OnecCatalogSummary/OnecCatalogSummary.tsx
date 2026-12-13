'use client';

import { Database } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui/badges';
import { EmptyState } from '@workspace/april-ui/feedback';
import { SectionCard } from '@workspace/april-ui/surfaces';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { isKnownCatalog } from '../../lib/onec-catalog-summary.util';
import type { OnecCatalogSummary as OnecCatalogSummaryRow } from '../../model';

export interface OnecCatalogSummaryProps {
    rows: OnecCatalogSummaryRow[];
    total: number;
    selected: string | null;
    isLoading: boolean;
    error: Error | null;
    onSelect: (catalog: string) => void;
}

/** Сводка справочников портала; строка открывает элементы справочника ниже. */
export function OnecCatalogSummary({
    rows,
    total,
    selected,
    isLoading,
    error,
    onSelect,
}: OnecCatalogSummaryProps) {
    return (
        <SectionCard
            title="Что загружено"
            description={
                rows.length > 0
                    ? `Справочников: ${rows.length} · записей: ${total}. Нажмите на справочник, чтобы открыть его элементы.`
                    : undefined
            }
        >
            {isLoading ? (
                <p className="text-sm text-muted-foreground">Загрузка…</p>
            ) : error ? (
                <p className="text-sm text-destructive">
                    {getApiErrorMessage(error, 'Сводка не загрузилась')}
                </p>
            ) : rows.length === 0 ? (
                <EmptyState
                    icon={Database}
                    title="Справочники ещё не загружены"
                    description="Выберите файл выгрузки из 1С и проверьте его в блоке «Загрузить выгрузку»."
                />
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Справочник</TableHead>
                            <TableHead className="text-right">Записей</TableHead>
                            <TableHead className="text-right">Папок</TableHead>
                            <TableHead className="text-right">Удалённых</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map(row => (
                            <TableRow
                                key={row.catalog}
                                data-state={row.catalog === selected ? 'selected' : undefined}
                            >
                                <TableCell>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            className="cursor-pointer text-left font-medium hover:underline"
                                            onClick={() => onSelect(row.catalog)}
                                        >
                                            {row.catalog}
                                        </button>
                                        {!isKnownCatalog(row.catalog) && (
                                            <ToneBadge
                                                tone="warning"
                                                variant="soft"
                                                size="sm"
                                                title="Ключа нет в списке выгрузки бухгалтера: загружен как есть, в соответствиях не участвует"
                                            >
                                                незнакомый
                                            </ToneBadge>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                    {row.total}
                                </TableCell>
                                <TableCell className="text-right tabular-nums text-muted-foreground">
                                    {row.folders}
                                </TableCell>
                                <TableCell
                                    className={cn(
                                        'text-right tabular-nums',
                                        row.removed > 0 ? 'text-warning' : 'text-muted-foreground',
                                    )}
                                >
                                    {row.removed}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </SectionCard>
    );
}
