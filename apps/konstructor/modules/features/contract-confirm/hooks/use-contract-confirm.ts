'use client';

import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    CONTRACT_DATE_CODES,
    contractDocumentActions,
    saveContractDealField,
    selectContractTermPlans,
    type ContractTermPlans,
} from '@/modules/entities/contract-document';
import {
    buildContractConfirmView,
    confirmEntriesOf,
    type ContractConfirmTarget,
} from '../lib/contract-confirm-view.util';

/** Планы нужны, только пока окно открыто: закрытое окно стор не слушает. */
const selectNoPlans = (): ContractTermPlans | null => null;

const DATE_CODE = { start: CONTRACT_DATE_CODES.start, end: CONTRACT_DATE_CODES.end } as const;

export type ContractConfirmDateKind = keyof typeof DATE_CODE;

/**
 * Окно подтверждения перед формированием договора: открытие, отмена и «ОК,
 * делаем». Запрос уходит только по подтверждению (`onConfirm`); отмена
 * оставляет менеджера на экране, ничего не отправив. Даты договора и срок
 * правятся прямо в окне, планы пересчитываются сразу: те же поля стоят на
 * экране договора, даты по blur пишутся в сделку.
 */
export const useContractConfirm = (target: ContractConfirmTarget, onConfirm: () => void) => {
    const dispatch = useAppDispatch();
    const [isOpen, setIsOpen] = useState(false);
    const plans = useAppSelector(isOpen ? selectContractTermPlans : selectNoPlans);
    const savingField = useAppSelector(state => state.contractDocument.savingField);
    const { scope, unitKey } = target;

    const view = useMemo(
        () => (plans ? buildContractConfirmView(confirmEntriesOf(plans, { scope, unitKey })) : null),
        [plans, scope, unitKey],
    );

    return {
        isOpen,
        view,
        /** Поле сделки, которое сейчас пишется в Bitrix: подсказка рядом с датой */
        savingDate: (kind: ContractConfirmDateKind): boolean => savingField === DATE_CODE[kind],
        open: () => setIsOpen(true),
        cancel: () => setIsOpen(false),
        confirm: () => {
            setIsOpen(false);
            onConfirm();
        },
        setDate: (kind: ContractConfirmDateKind, value: string) =>
            dispatch(contractDocumentActions.setDealField({ code: DATE_CODE[kind], value })),
        saveDate: (kind: ContractConfirmDateKind) => void dispatch(saveContractDealField(DATE_CODE[kind])),
        setMonths: (value: string) => dispatch(contractDocumentActions.contractMonthsSet(value)),
    };
};

export type ContractConfirmController = ReturnType<typeof useContractConfirm>;
