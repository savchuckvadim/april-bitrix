'use client';

import { ChipSelect } from '@workspace/april-ui/fields';
import type { KContract } from '@/modules/entities/catalog';

export interface SetContractSelectProps {
    /** null — у товаров набора договоры разные */
    value: string | null;
    contracts: KContract[];
    disabled: boolean;
    onChange: (contractCode: string) => void;
}

/** Тип договора набора: один на все его товары, поэтому стоит в строке набора. */
export const SetContractSelect = ({ value, contracts, disabled, onChange }: SetContractSelectProps) => {
    if (!contracts.length) return null;

    return (
        <ChipSelect
            ariaLabel="Тип договора набора"
            placeholder="Договоры разные"
            className="w-44"
            value={value ?? ''}
            disabled={disabled}
            options={contracts.map(contract => ({ code: contract.code, name: contract.name }))}
            onChange={onChange}
        />
    );
};
