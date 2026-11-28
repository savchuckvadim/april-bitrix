'use client';

import { useContractNumber } from '../hooks/use-contract-number';
import { ContractDealFieldInput } from './ContractDealFieldInput';

/** Номер договора в итоге экрана, когда договор один. */
export const ContractNumberField = () => {
    const contract = useContractNumber();

    return (
        <ContractDealFieldInput
            id="contract-number"
            label="Номер договора"
            type="string"
            value={contract.contractNumber}
            onChange={contract.setContractNumber}
        />
    );
};
