'use client';

import { MicroSelect } from '@workspace/april-ui/fields';
import type {
    Catalog,
    KComplect,
    KContract,
    KSupply,
} from '@/modules/entities/catalog';
import type { KRow } from '@/modules/entities/row-set';
import { OdSelect } from '@/modules/features/custom-od';

interface RowRefsSelectsProps {
    row: KRow;
    catalog: Catalog;
    allComplects: KComplect[];
    availableSupplies: KSupply[];
    availableContracts: KContract[];
    /** Комплект основного набора: выбран на шаге «Комплект», селекта нет */
    complectLocked: boolean;
    /** Договор выбирается в строке набора, селекта нет */
    contractLocked: boolean;
    disabled: boolean;
    onChange: (
        next: Partial<{
            complectCode: string;
            supplyCode: string;
            contractCode: string;
        }>,
    ) => void;
}

/** Селекты товара Гаранта: комплект × ОД (с X-ОД); договор — когда общего для набора нет */
export const RowRefsSelects = ({
    row,
    catalog,
    allComplects,
    availableSupplies,
    availableContracts,
    complectLocked,
    contractLocked,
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
        {contractLocked ? null : (
            <MicroSelect
                ariaLabel="Тип договора"
                value={row.refs.contractCode}
                disabled={disabled}
                options={availableContracts.map(contract => ({
                    value: contract.code,
                    label: contract.name,
                }))}
                onChange={contractCode => onChange({ contractCode })}
            />
        )}
    </div>
);
