'use client';

import { useContractUnits } from '../hooks/use-contract-units';
import { ContractUnitCard } from './ContractUnitCard';

/**
 * Договоры по вариантам комплекта: по карточке на каждый вариант. «Сформировать
 * все договоры» стоит в итоге справа, в карточке остаётся «Сформировать» одного.
 */
export const ContractUnitsSection = () => {
    const contracts = useContractUnits();

    return (
        <>
            {contracts.units.map(unit => (
                <ContractUnitCard key={unit.key} unit={unit} />
            ))}
        </>
    );
};
