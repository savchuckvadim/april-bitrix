'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { contractDocumentActions } from '@/modules/entities/contract-document';

/**
 * Номер одного договора. Он живёт в состоянии документа и в поля сделки не
 * пишется; у договоров по вариантам номера свои, в карточках единиц.
 */
export const useContractNumber = () => {
    const dispatch = useAppDispatch();
    const contractNumber = useAppSelector(state => state.contractDocument.contractNumber);

    return {
        contractNumber,
        setContractNumber: (value: string) => dispatch(contractDocumentActions.setContractNumber(value)),
    };
};
