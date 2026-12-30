'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    contractDocumentActions,
    fetchContractForm,
    isPrintedByGarant,
    selectContractForm,
    selectContractFormStatus,
    selectContractSpecification,
    selectContractTermPlans,
} from '@/modules/entities/contract-document';
import { useSpecificationView } from './use-specification-view';

/**
 * Спецификация живого договора: основные строки, суммы общей формы и
 * подробности по разделам — инфоблоки, энциклопедии решений, Legal Tech.
 * Форма запрашивается заново на каждом входе на экран и после смены сборки,
 * отдельная кнопка нужна только после сбоя.
 */
export const useContractSpecification = () => {
    const dispatch = useAppDispatch();
    const status = useAppSelector(selectContractFormStatus);
    const error = useAppSelector(state => state.contractDocument.formError);
    const specification = useAppSelector(selectContractSpecification);
    const contractForm = useAppSelector(selectContractForm);
    const plan = useAppSelector(state => selectContractTermPlans(state).single);
    const printedByGarant = useAppSelector(state => isPrintedByGarant(state, state.rowSet.general));

    return useSpecificationView({
        status,
        error,
        specification,
        contractForm,
        plan,
        printedByGarant,
        onChange: (code, value) => dispatch(contractDocumentActions.setSpecificationValue({ code, value })),
        onRetry: () => void dispatch(fetchContractForm()),
    });
};
