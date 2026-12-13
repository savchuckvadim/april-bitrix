'use client';

import { Pencil, RotateCcw } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { ToneBadge } from '@workspace/april-ui/badges';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import {
    displayName,
    requisitesOf,
    synonymOf,
} from '../../../lib/onec-catalog-item.util';
import type { OnecCatalogItem } from '../../../model';

export interface OnecCatalogItemRowProps {
    item: OnecCatalogItem;
    showRequisites: boolean;
    restoring: boolean;
    onEdit: () => void;
    onRestore: () => void;
}

/** Строка элемента: код, имя, GUID, реквизиты, признаки и действия. */
export function OnecCatalogItemRow({
    item,
    showRequisites,
    restoring,
    onEdit,
    onRestore,
}: OnecCatalogItemRowProps) {
    const synonym = synonymOf(item);

    return (
        <TableRow className={cn(item.removed && 'opacity-60')}>
            <TableCell className="font-mono text-xs">{item.code ?? '—'}</TableCell>
            <TableCell>
                <span className="font-medium">{displayName(item.name)}</span>
                {synonym && (
                    <span className="block text-xs text-muted-foreground">{synonym}</span>
                )}
            </TableCell>
            <TableCell
                className="max-w-64 truncate font-mono text-xs text-muted-foreground"
                title={item.itemKey}
            >
                {item.guid ?? '—'}
            </TableCell>
            {showRequisites && (
                <TableCell className="text-xs tabular-nums">{requisitesOf(item)}</TableCell>
            )}
            <TableCell>
                <div className="flex flex-wrap gap-1">
                    {item.isFolder && (
                        <ToneBadge tone="info" variant="soft" size="sm">
                            папка
                        </ToneBadge>
                    )}
                    {item.removed && (
                        <ToneBadge tone="destructive" variant="soft" size="sm">
                            нет в выгрузке
                        </ToneBadge>
                    )}
                </div>
            </TableCell>
            <TableCell>
                <div className="flex justify-end gap-1">
                    <IconAction icon={Pencil} label="Поправить" hint="Имя и код элемента" onClick={onEdit} />
                    {item.removed && (
                        <IconAction
                            icon={RotateCcw}
                            label="Восстановить"
                            hint="Вернуть элемент в справочник. Если его не будет и в следующей выгрузке, он снова станет удалённым."
                            disabled={restoring}
                            onClick={onRestore}
                        />
                    )}
                </div>
            </TableCell>
        </TableRow>
    );
}
