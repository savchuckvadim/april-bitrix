'use client';

import { useState } from 'react';
import { nanoid } from '@reduxjs/toolkit';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    filterContractsForSupply,
    resolveContractForSupplyChange,
    resolveRefsForComplectChange,
    selectCatalog,
} from '@/modules/entities/catalog';
import { defaultCompositionFor } from '@/modules/entities/composition';
import {
    canAddComparisonSet,
    contractChangeNotice,
    createSet,
    leadGarantRow,
    MAIN_ROW_KEY,
    rowSetActions,
    selectAlternativeSets,
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
    suppliesInSet,
    type RowSet,
} from '@/modules/entities/row-set';
import {
    BUILDER_NO_COMMON_CONTRACT,
    builderContractChoice,
    builderContractLabel,
    initialBuilderRefs,
    planRowAdd,
} from '../lib/row-builder.util';
import type { RowBuilderTarget } from '../model/types';

/**
 * Мастер добавления Гаранта в свой раздел шага цен: «Основные» — главный или
 * дополнительный Гарант (со своими поставкой/наполнением), «Для сравнения» —
 * новый набор (лимит 7). Выбор стартует с главного товара: набор для
 * сравнения обычно собирают похожим на основной.
 * Вид доступа в наборе один, его задаёт ведущий товар: в «Основном» мастер
 * предлагает только поставки вида главного товара (suppliesInSet); новый
 * набор для сравнения — любые.
 * Договор в наборе общий, правило одно для обоих разделов
 * (builderContractChoice): товар берёт договор набора, в который встаёт, если
 * он ему подходит; иначе в чипах только договоры, подходящие и товару, и
 * набору, выбор станет договором набора. У нового набора для сравнения и у
 * старой сделки с разными договорами общего договора нет: товар встаёт со
 * своим. Количество нового товара — количество набора (planRowAdd).
 */
export const useRowBuilder = (target: RowBuilderTarget, onDone: () => void) => {
    const dispatch = useAppDispatch();
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const general = useAppSelector(selectGeneralSet);
    const alternative = useAppSelector(selectAlternativeSets);
    const mainRow = useAppSelector(selectMainRow);

    // «Для сравнения» всегда открывает новый набор: вида доступа и договора у него ещё нет
    const targetSet = target === 'general' ? general : null;
    // мастер монтируется открытым — образец (главный, иначе ведущий) читаем один раз, на старте;
    // поставка — из допустимых набору (initialBuilderRefs)
    const [initial] = useState(() => initialBuilderRefs(catalog, targetSet, mainRow ?? leadGarantRow(general)));
    const [complectCode, setComplect] = useState(initial.complectCode);
    const [supplyCode, setSupply] = useState(initial.supplyCode);
    const [chosenContractCode, setContract] = useState(initial.contractCode);

    const selectedComplect = catalog.complects.byCode[complectCode] ?? null;
    const availableSupplies = selectedComplect
        ? suppliesInSet(catalog, targetSet, selectedComplect.type, null)
        : [];
    const rowContracts = selectedComplect
        ? filterContractsForSupply(catalog, selectedComplect.type, supplyCode)
        : [];

    const choice = builderContractChoice(catalog, targetSet, rowContracts, chosenContractCode);
    const { contractCode } = choice;

    /** Смена комплекта тянет цепочку сброса поставки → договора */
    const setComplectCode = (code: string) => {
        setComplect(code);
        const resolved = resolveRefsForComplectChange(catalog, code, {
            supplyCode,
            contractCode,
        });
        if (resolved) {
            setSupply(resolved.supplyCode);
            setContract(resolved.contractCode);
        }
    };

    const setSupplyCode = (code: string) => {
        setSupply(code);
        if (!selectedComplect) return;
        const resolved = resolveContractForSupplyChange(
            catalog,
            selectedComplect.type,
            code,
            contractCode,
        );
        if (resolved) setContract(resolved);
    };

    /** Товар в набор; isNewSet — набор для сравнения создаётся вместе с ним */
    const buildRowInto = (
        set: RowSet,
        role: 'main' | 'comparison' | 'additional',
        key: string,
        isNewSet = false,
    ): boolean => {
        if (!selectedComplect || !context.regionCode || choice.isUnavailable) return false;
        const change = planRowAdd(catalog, context, set, {
            key,
            role,
            complectCode,
            supplyCode,
            contractCode,
            composition: defaultCompositionFor(selectedComplect, catalog, context.regionCode),
        });
        if (!change) return false;
        if (!change.ok) {
            toast.error(change.message);
            return false;
        }
        if (isNewSet) dispatch(rowSetActions.addComparisonSet(set.id));
        dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
        dispatch(rowSetActions.selectRow(key));
        if (change.contract?.setWide) {
            toast.info(contractChangeNotice(catalog, change.contract, 'contract'));
        }
        return true;
    };

    const hasMain = general.rows.some(row => row.role === 'main');
    const canAddComparison = canAddComparisonSet(alternative);

    const addToGeneral = () =>
        hasMain
            ? buildRowInto(general, 'additional', `general_add_${nanoid(6)}`)
            : buildRowInto(general, 'main', MAIN_ROW_KEY);

    const addComparison = () => {
        if (!canAddComparison) return false;
        const set = createSet(nanoid(8), 'alternative');
        return buildRowInto(set, 'comparison', `${set.id}_garant`, true);
    };

    return {
        catalog,
        catalogReady: catalog.complects.prof.length > 0,
        complects: [...catalog.complects.prof, ...catalog.complects.universal],
        complectCode,
        supplyCode,
        contractCode,
        /** Договор задан набором, выбирать его в мастере не нужно */
        isContractFixed: choice.isFixed,
        setComplectCode,
        setSupplyCode,
        setContractCode: setContract,
        availableSupplies,
        /** Договоры в чипах: подходящие и товару, и набору */
        availableContracts: choice.contracts,
        /** «Тип договора», а если выбор сменит договор набора — с пометкой об этом */
        contractLabel: builderContractLabel(choice),
        /** У поставки нет договора, общего с набором: подсказка вместо чипов */
        contractHint: choice.isUnavailable ? BUILDER_NO_COMMON_CONTRACT : null,
        /** Подпись кнопки добавления — по разделу, из которого открыт мастер */
        submitLabel:
            target === 'comparison'
                ? 'Добавить набор'
                : hasMain
                  ? 'Добавить к основным'
                  : 'Добавить главный товар',
        canSubmit: (target === 'comparison' ? canAddComparison : true) && !choice.isUnavailable,
        /** Добавить в свой раздел; собралась строка — мастер закрывается */
        submit: () => {
            const added = target === 'comparison' ? addComparison() : addToGeneral();
            if (added) onDone();
        },
    };
};
