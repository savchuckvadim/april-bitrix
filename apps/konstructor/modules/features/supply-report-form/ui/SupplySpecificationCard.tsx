'use client';

import { SpecificationCard } from '@/modules/features/contract-form';
import { useSupplySpecification } from '../hooks/use-supply-specification';

/** Спецификация на экране отчёта о поставке: её правки печатают отчёт и заявка. */
export const SupplySpecificationCard = () => {
    const { spec, description } = useSupplySpecification();

    return <SpecificationCard spec={spec} description={description} />;
};
