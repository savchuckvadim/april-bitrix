'use client';

import { useContractSpecification } from '../hooks/use-contract-specification';
import { SPECIFICATION_DESCRIPTION } from '../lib/contract-specification-note';
import { SpecificationCard } from './SpecificationCard';

/** Спецификация живого договора (Приложение). */
export const ContractSpecificationCard = () => {
    const spec = useContractSpecification();

    return <SpecificationCard spec={spec} description={SPECIFICATION_DESCRIPTION} />;
};
