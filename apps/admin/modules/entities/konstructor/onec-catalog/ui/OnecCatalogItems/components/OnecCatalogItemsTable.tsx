'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import type { OnecCatalogItem } from '../../../model';
import { OnecCatalogItemRow } from './OnecCatalogItemRow';

export interface OnecCatalogItemsTableProps {
    items: OnecCatalogItem[];
    isLoading: boolean;
    /** Колонка ИНН / КПП (организации). */
    showRequisites: boolean;
    restoringId: string | null;
    onEdit: (item: OnecCatalogItem) => void;
    onRestore: (item: OnecCatalogItem) => void;
}

/** Элементы страницы таблицей. */
export function OnecCatalogItemsTable({
    items,
    isLoading,
    showRequisites,
    restoringId,
    onEdit,
    onRestore,
}: OnecCatalogItemsTableProps) {
    if (isLoading) {
        return <p className="text-sm text-muted-foreground">Загрузка…</p>;
    }
    if (items.length === 0) {
        return <p className="text-sm text-muted-foreground">Ничего не найдено.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-28">Код</TableHead>
                        <TableHead>Наименование</TableHead>
                        <TableHead>GUID</TableHead>
                        {showRequisites && <TableHead>ИНН / КПП</TableHead>}
                        <TableHead>Признаки</TableHead>
                        <TableHead className="w-20" />
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.map(item => (
                        <OnecCatalogItemRow
                            key={item.id}
                            item={item}
                            showRequisites={showRequisites}
                            restoring={restoringId === item.id}
                            onEdit={() => onEdit(item)}
                            onRestore={() => onRestore(item)}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
