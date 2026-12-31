'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    buildFallbackVariantTitle,
    canRejectVariant,
    canRestoreVariant,
    closeComplectVariant,
    createComplectVariant,
    deleteComplectVariant,
    openComplectVariant,
    reloadFailedVariants,
    selectComplectVariantState,
    selectVariantDeleteBlocker,
    selectVariantRecords,
    selectVariantsBusy,
    selectVariantStageOf,
    setComplectVariantStage,
    type ComplectVariantRecordDto,
    type ComplectVariantStage,
} from '@/modules/entities/complect-variant';
import { selectVariantsAvailable } from '../model/variants-availability.selectors';

/**
 * Данные и действия вариантов комплекта: открыть, создать, закрыть, удалить,
 * отклонить и вернуть. Список грузит слушатель на входе (start-store-listeners), не
 * загрузился — `reload`; смарт на портале не установлен или сделки нет — `hasSmart: false`, варианты не показываются,
 * конструктор работает как раньше. Какие варианты идут в договор и отчёт, решает
 * режим сделки на этих экранах (feature complect-mode-select).
 */
export const useComplectVariants = () => {
    const dispatch = useAppDispatch();
    // смарт вариантов есть и открыта сделка: из компании без сделки варианты не показываются
    const hasSmart = useAppSelector(selectVariantsAvailable);
    const variantState = useAppSelector(selectComplectVariantState);
    const records = useAppSelector(selectVariantRecords);
    const isBusy = useAppSelector(selectVariantsBusy);
    const stageOf = useAppSelector(selectVariantStageOf);
    const deleteBlockerOf = useAppSelector(selectVariantDeleteBlocker);
    const [newTitle, setNewTitle] = useState('');

    const titleOf = (record: ComplectVariantRecordDto): string => {
        const item = variantState.items.find(
            candidate => candidate.id === Number(record.variantSmartId),
        );
        return item?.title || `Вариант ${record.variantSmartId ?? record.id}`;
    };

    return {
        hasSmart,
        records,
        /** Активный указатель: живое состояние точно этот вариант */
        openVariantSmartId: variantState.openVariantSmartId,
        /** Подсказка из настроек сделки: какой вариант открывали в прошлый раз */
        lastOpenVariantSmartId: variantState.lastOpenVariantSmartId,
        isBusy,
        /** Названия и стадии из Битрикса ещё грузятся — карточки показывают загрузку */
        areDetailsLoading: variantState.itemsStatus === 'loading',
        status: variantState.status,
        error: variantState.error,
        /** Загрузить список ещё раз, если он не загрузился */
        reload: () => dispatch(reloadFailedVariants()),
        stageOf,
        titleOf,
        /** «Отклонить» нужно, пока итог по варианту не подведён (финальной стадии нет) */
        canReject: (variantSmartId: number | null) =>
            variantSmartId !== null && canRejectVariant(stageOf(variantSmartId)),
        /** «Вернуть» есть только у отклонённого варианта */
        canRestore: (variantSmartId: number | null) =>
            variantSmartId !== null && canRestoreVariant(stageOf(variantSmartId)),
        newTitle,
        setNewTitle,
        create: () => {
            const title =
                newTitle.trim() ||
                buildFallbackVariantTitle(
                    variantState.items.map(item => item.title),
                    Math.max(variantState.items.length, variantState.records.length),
                );
            setNewTitle('');
            return dispatch(createComplectVariant(title));
        },
        open: (record: ComplectVariantRecordDto) =>
            dispatch(openComplectVariant(record)),
        close: () => dispatch(closeComplectVariant()),
        setStage: (variantSmartId: number, stage: ComplectVariantStage) =>
            dispatch(setComplectVariantStage(variantSmartId, stage)),
        /** Почему вариант не удалить (открыт в редакторе, принадлежит другому периоду); null — можно */
        deleteBlockerOf,
        /** Удаление насовсем: база конструктора, затем элемент в Битриксе */
        remove: (variantSmartId: number) =>
            dispatch(deleteComplectVariant(variantSmartId)),
    };
};

/** Данные и действия вариантов: то, что хук отдаёт строкам и панели. */
export type ComplectVariantsState = ReturnType<typeof useComplectVariants>;
