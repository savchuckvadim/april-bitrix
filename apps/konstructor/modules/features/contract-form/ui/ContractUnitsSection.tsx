'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectContractUnits } from '@/modules/entities/contract-document';
import { ContractUnitCard } from './ContractUnitCard';

export interface ContractUnitsSectionProps {
    /** Варианты идут спецификациями одного договора, свой договор у них не формируется */
    isCommon: boolean;
}

/**
 * Варианты комплекта в договоре: по карточке на каждый вариант. Главная кнопка
 * стоит в итоге справа; у отдельных договоров в карточке есть и своя.
 */
export const ContractUnitsSection = ({ isCommon }: ContractUnitsSectionProps) => {
    const { units } = useAppSelector(selectContractUnits);

    return (
        <>
            {units.map((unit, index) => (
                <ContractUnitCard key={unit.key} unit={unit} specificationNumber={isCommon ? index + 1 : null} />
            ))}
        </>
    );
};
