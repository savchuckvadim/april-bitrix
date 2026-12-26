'use client';

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Badge } from '@workspace/ui/components/badge';
import { resolveSupply, type Catalog } from '@/modules/entities/catalog';
import { measureNameOf, type KRow } from '@/modules/entities/row-set';
import type { KComplect, KSupply } from '@/modules/entities/catalog';
import { rowRefsEditLabel } from '../lib/row-refs-edit-label.util';
import { RowRefsSelects } from './RowRefsSelects';

interface RowRefsLineProps {
    row: KRow;
    catalog: Catalog;
    allComplects: KComplect[];
    availableSupplies: KSupply[];
    canEdit: boolean;
    /** Комплект основного набора: выбран на шаге «Комплект», здесь не меняется */
    complectLocked: boolean;
    /** Договор один на все товары набора: подсказка, где его менять */
    contractHint: string;
    onChange: (
        next: Partial<{
            complectCode: string;
            supplyCode: string;
        }>,
    ) => void;
}

/**
 * Рефы garant-строки — читаемой строкой «Вид поставки • Договор • мера»
 * (легаси NoFunctionalSupplyArea); ⚙ раскрывает селекты правки
 * (комплект / ОД с X-ОД) — редактирование по требованию. Договор меняют в
 * строке набора, в правке на его месте подсказка.
 */
export const RowRefsLine = ({
    row,
    catalog,
    allComplects,
    availableSupplies,
    canEdit,
    complectLocked,
    contractHint,
    onChange,
}: RowRefsLineProps) => {
    const [editing, setEditing] = useState(false);
    const supply = resolveSupply(catalog, row.refs.supplyCode);
    const contract = catalog.contracts.byCode[row.refs.contractCode];
    const editLabel = rowRefsEditLabel({ complectLocked });

    if (editing && canEdit) {
        return (
            <div className="flex items-center gap-2">
                <RowRefsSelects
                    row={row}
                    catalog={catalog}
                    allComplects={allComplects}
                    availableSupplies={availableSupplies}
                    complectLocked={complectLocked}
                    contractHint={contractHint}
                    disabled={false}
                    onChange={onChange}
                />
                <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                    готово
                </button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span>
                {[
                    supply?.name,
                    contract?.name,
                    measureNameOf(row.price, contract),
                ]
                    .filter(Boolean)
                    .join(' • ')}
            </span>
            {row.price.estimated ? (
                <Badge
                    variant="outline"
                    className="h-4 px-1 text-[0.625rem] font-normal"
                    title="X-ОД: подставлена цена ближайшей справочной поставки — задайте цену вручную"
                >
                    цена ориентировочная
                </Badge>
            ) : null}
            {canEdit ? (
                <button
                    type="button"
                    onClick={() => setEditing(true)}
                    aria-label={editLabel}
                    title={editLabel}
                    className="rounded p-0.5 hover:bg-muted hover:text-foreground"
                >
                    <Settings2 className="h-3.5 w-3.5" />
                </button>
            ) : null}
        </div>
    );
};
