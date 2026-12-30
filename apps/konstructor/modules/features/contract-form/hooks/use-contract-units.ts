'use client';

import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import {
    contractUnitsProgressOf,
    generateContractUnits,
    selectContractUnits,
    selectSeparateContractsNote,
    separateContractsBlocker,
} from '@/modules/entities/contract-document';
import { useContractConfirm } from '@/modules/features/contract-confirm';
import { contractGenerateButtonState } from '../lib/contract-summary.util';

const ALL_CONTRACTS = { scope: 'all' } as const;

/**
 * Отдельные договоры вариантов: «Сформировать все» ведёт себя как кнопка
 * одиночного договора: окно подтверждения со сроком и суммой каждого договора,
 * по «ОК, делаем» экран загрузки на всё время, во фрейме после успеха всех
 * договоров окно уходит в сделку (документы уже в таймлайне).
 */
export const useContractUnits = () => {
    const dispatch = useAppDispatch();
    const { units } = useAppSelector(selectContractUnits);
    const unitStates = useAppSelector(state => state.contractDocument.units);
    const separateNote = useAppSelector(selectSeparateContractsNote);
    const blocker = useAppSelector(separateContractsBlocker);
    const progress = useMemo(
        () =>
            contractUnitsProgressOf(
                unitStates,
                units.map(unit => unit.key),
            ),
        [units, unitStates],
    );

    const generateAll = () =>
        void dispatch(runDocumentToDeal('Формирую договоры…', () => dispatch(generateContractUnits())));
    const confirm = useContractConfirm(ALL_CONTRACTS, generateAll);

    return {
        unitsCount: units.length,
        /** Выбран один договор на все варианты, а шаблон печатает один комплект */
        separateNote,
        button: contractGenerateButtonState({ scope: 'all', blocker, isGenerating: progress.isGenerating }),
        doneCount: progress.doneCount,
        confirm,
    };
};
