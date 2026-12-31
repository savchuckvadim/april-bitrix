'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    contractDocumentActions,
    fetchContractUnitForm,
    selectContractTermPlans,
    selectContractUnitState,
    type ContractFormField,
    type ContractSpecificationItem,
    type ContractUnit,
} from '@/modules/entities/contract-document';
import { contractSpecificationNote } from '../lib/contract-specification-note';
import { useSpecificationView } from './use-specification-view';

const NO_ITEMS: ContractSpecificationItem[] = [];
const NO_FIELDS: ContractFormField[] = [];

/**
 * Спецификация договорной единицы: те же основные строки, суммы и подробности,
 * что у живого договора, но значения и правки свои. Вся спецификация
 * сворачивается: карточек в списке несколько, и свёрнутая карточка короче.
 */
export const useContractUnitSpecification = ({ key: unitKey, general }: ContractUnit) => {
    const dispatch = useAppDispatch();
    const unit = useAppSelector(state => selectContractUnitState(state, unitKey));
    const note = useAppSelector(state => contractSpecificationNote(state, general));
    const plan = useAppSelector(
        state => selectContractTermPlans(state).units.find(item => item.key === unitKey)?.plan ?? null,
    );
    const [isOpen, setOpen] = useState(false);

    const view = useSpecificationView({
        status: unit?.formStatus ?? 'idle',
        error: unit?.formError ?? null,
        specification: unit?.specification ?? NO_ITEMS,
        contractForm: unit?.contractForm ?? NO_FIELDS,
        plan,
        note,
        onChange: (code, value) =>
            dispatch(contractDocumentActions.unitSpecificationValue({ key: unitKey, code, value })),
        onRetry: () => void dispatch(fetchContractUnitForm(unitKey)),
    });

    return { ...view, isOpen, setOpen };
};
