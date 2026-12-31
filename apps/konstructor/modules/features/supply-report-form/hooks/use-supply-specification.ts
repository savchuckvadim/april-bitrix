'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    contractDocumentActions,
    fetchContractForm,
    fetchContractUnitForm,
    selectContractTermPlans,
} from '@/modules/entities/contract-document';
import { openSpecificationFormOf, selectOpenSpecificationUnit } from '@/modules/entities/supply-report-document';
import { useSpecificationView } from '@/modules/features/contract-form';
import { selectSupplySpecificationDescription, selectSupplySpecificationNote } from '../lib/supply-specification-text';

/**
 * Спецификация на экране отчёта: та же форма, из которой её возьмёт отчёт.
 * Варианты проданы вместе и у открытого есть своя форма с экрана договора —
 * правится она, иначе форма открытой сборки.
 */
export const useSupplySpecification = () => {
    const dispatch = useAppDispatch();
    const unitKey = useAppSelector(state => selectOpenSpecificationUnit(state)?.key ?? null);
    const status = useAppSelector(state => openSpecificationFormOf(state).formStatus);
    const error = useAppSelector(state => openSpecificationFormOf(state).formError);
    const specification = useAppSelector(state => openSpecificationFormOf(state).specification);
    const contractForm = useAppSelector(state => openSpecificationFormOf(state).contractForm);
    const plan = useAppSelector(state => {
        const { single, units } = selectContractTermPlans(state);
        return unitKey === null ? single : (units.find(({ key }) => key === unitKey)?.plan ?? null);
    });
    const note = useAppSelector(selectSupplySpecificationNote);
    const description = useAppSelector(selectSupplySpecificationDescription);

    const spec = useSpecificationView({
        status,
        error,
        specification,
        contractForm,
        plan,
        note,
        onChange: (code, value) =>
            dispatch(
                unitKey === null
                    ? contractDocumentActions.setSpecificationValue({ code, value })
                    : contractDocumentActions.unitSpecificationValue({ key: unitKey, code, value }),
            ),
        onRetry: () => void dispatch(unitKey === null ? fetchContractForm() : fetchContractUnitForm(unitKey)),
    });

    return { spec, description };
};
