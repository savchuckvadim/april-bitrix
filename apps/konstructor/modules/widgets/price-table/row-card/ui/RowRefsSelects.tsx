'use client';

import { MicroSelect } from '@workspace/april-ui/fields';
import type { Catalog, KComplect, KSupply } from '@/modules/entities/catalog';
import type { KRow } from '@/modules/entities/row-set';
import { OdSelect } from '@/modules/features/custom-od';

interface RowRefsSelectsProps {
    row: KRow;
    catalog: Catalog;
    allComplects: KComplect[];
    availableSupplies: KSupply[];
    /** Комплект основного набора: выбран на шаге «Комплект», селекта нет */
    complectLocked: boolean;
    /** Договор общий для набора, селекта нет: подсказка, где его менять */
    contractHint: string;
    disabled: boolean;
    onChange: (
        next: Partial<{
            complectCode: string;
            supplyCode: string;
        }>,
    ) => void;
}

/** Селекты товара Гаранта: комплект × ОД (с X-ОД); на месте договора — подсказка */
export const RowRefsSelects = ({
    row,
    catalog,
    allComplects,
    availableSupplies,
    complectLocked,
    contractHint,
    disabled,
    onChange,
}: RowRefsSelectsProps) => (
    <div className="flex flex-wrap gap-2">
        {complectLocked ? null : (
            <MicroSelect
                ariaLabel="Комплект"
                value={row.refs.complectCode ?? ''}
                disabled={disabled}
                options={allComplects.map(complect => ({
                    value: complect.code,
                    label: complect.title,
                }))}
                onChange={complectCode => onChange({ complectCode })}
            />
        )}
        <OdSelect
            variant="micro"
            catalog={catalog}
            supplies={availableSupplies}
            value={row.refs.supplyCode}
            disabled={disabled}
            onChange={supplyCode => onChange({ supplyCode })}
        />
        <span className="self-center text-xs text-muted-foreground">{contractHint}</span>
    </div>
);
